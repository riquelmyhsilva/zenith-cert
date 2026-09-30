// scripts/deduplicate-questions.ts
//
// Script seguro para remoção de questões duplicadas no Firestore.
//
// REGRAS DE PRIORIDADE (Qual questão é mantida?):
// 1. Prioridade Máxima: Questões validadas por administrador (verifiedByAdmin === true).
// 2. Prioridade Secundária: Versão com timestamp mais recente (updatedAt ou uploadedAt).
// 3. Critério de Desempate: Maior completude de dados (explicações, notas, etc).
//
// SEGURANÇA:
// - Por padrão executa em modo DRY-RUN (apenas simulação / análise, sem alterar o banco).
// - Ao executar com --execute, gera um backup local automático em JSON de todos os docs antes de deletar.
// - Realiza deleções em lotes (batches de até 400 documentos) para respeitar os limites do Firestore.
//
// USO:
//   Simulação (Dry-run):
//     npx tsx scripts/deduplicate-questions.ts [service-account.json]
//
//   Execução Real (com exclusão e backup automático):
//     npx tsx scripts/deduplicate-questions.ts --execute [service-account.json]
//
//   Filtrando por certificação específica:
//     npx tsx scripts/deduplicate-questions.ts --cert=DP-900 --execute

import admin from "firebase-admin";
import fs from "fs";
import path from "path";

// --- Configurações e Argumentos de Linha de Comando ---
const args = process.argv.slice(2);
const isExecuteMode = args.includes("--execute") || args.includes("--force");
const certArg = args.find((a) => a.startsWith("--cert="))?.replace("--cert=", "");
const positionalArgs = args.filter((a) => !a.startsWith("--"));
const serviceAccountPath = positionalArgs[0] || "./service-account.json";

interface QuestionDoc {
  id: string;
  certification?: string;
  topic?: string;
  questionText?: string;
  questionType?: string;
  sourceQuestionNumber?: number;
  verifiedByAdmin?: boolean;
  needsReview?: boolean;
  reviewNote?: string;
  explanation?: string;
  updatedAt?: string | number | admin.firestore.Timestamp;
  uploadedAt?: string | number | admin.firestore.Timestamp;
  [key: string]: any;
}

// --- 1. Inicializa o Firestore Admin SDK ---
let db: admin.firestore.Firestore | null = null;
const customCredentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || (positionalArgs[0] && positionalArgs[0].endsWith(".json") ? positionalArgs[0] : null);

if (customCredentialPath && fs.existsSync(path.resolve(process.cwd(), customCredentialPath))) {
  const resolvedPath = path.resolve(process.cwd(), customCredentialPath);
  const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, "utf-8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id || "zenith-cert",
  });
  db = admin.firestore();
  console.log(`\n[AUTH] [Firebase Admin] Conectado via arquivo de credenciais: ${customCredentialPath}`);
} else {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.GCLOUD_PROJECT || "zenith-cert",
    });
    db = admin.firestore();
    console.log("\n[AUTH] [Firebase Admin] Conectado via Application Default Credentials (ADC).");
  } catch (e) {
    console.error(`\n[ERRO] ERRO: Nenhuma credencial do Firebase/GCP autenticada!`);
    console.error(`Execute 'gcloud auth application-default login' ou defina GOOGLE_APPLICATION_CREDENTIALS.`);
    console.error(`\nUso: npx tsx scripts/deduplicate-questions.ts [--execute] [--cert=DP-900] [caminho/para/chave.json]\n`);
    process.exit(1);
  }
}

// --- 2. Funções Utilitárias de Normalização e Pontuação ---

function normalizeText(text?: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove acentos
    .replace(/[^a-z0-9]/g, "") // remove pontuações e espaços
    .slice(0, 100); // primeiros 100 caracteres normalizados
}

function getDedupKey(q: QuestionDoc): string {
  const cert = (q.certification || "UNKNOWN").toUpperCase();
  if (typeof q.sourceQuestionNumber === "number" && !isNaN(q.sourceQuestionNumber)) {
    return `${cert}::num_${q.sourceQuestionNumber}`;
  }
  // Se não tiver sourceQuestionNumber, agrupa por tipo de questão e enunciado normalizado
  return `${cert}::${q.questionType || "any"}::${normalizeText(q.questionText)}`;
}

function parseDateToMillis(dateVal?: any): number {
  if (!dateVal) return 0;
  if (typeof dateVal === "number") return dateVal;
  if (typeof dateVal === "string") {
    const parsed = Date.parse(dateVal);
    return isNaN(parsed) ? 0 : parsed;
  }
  if (typeof dateVal === "object" && typeof dateVal.toMillis === "function") {
    return dateVal.toMillis();
  }
  if (typeof dateVal === "object" && dateVal._seconds) {
    return dateVal._seconds * 1000;
  }
  return 0;
}

/**
 * Calcula uma pontuação de relevância para determinar qual versão manter:
 * - verifiedByAdmin = true: +1.000.000.000.000 (prioridade máxima absoluta)
 * - Timestamp de alteração/upload: milissegundos adicionados diretamente
 * - Presença de explicação: +1.000.000
 * - Presença de imagem: +500.000
 */
function calculateQuestionScore(q: QuestionDoc): number {
  let score = 0;

  // 1. Validação Humana / Curadoria por Admin
  if (q.verifiedByAdmin === true) {
    score += 1_000_000_000_000;
  }

  // 2. Data de modificação / upload mais recente
  const updateMillis = parseDateToMillis(q.updatedAt);
  const uploadMillis = parseDateToMillis(q.uploadedAt);
  const latestTimestamp = Math.max(updateMillis, uploadMillis);
  score += latestTimestamp;

  // 3. Completude de dados
  if (q.explanation && q.explanation.trim().length > 10) {
    score += 1_000_000;
  }
  if (q.imageUrl && q.imageUrl.trim().length > 5) {
    score += 500_000;
  }
  if (q.needsReview === false) {
    score += 100_000;
  }

  return score;
}

// --- 3. Execução Principal ---

async function runDeduplication() {
  console.log("================================================================================");
  console.log("             ZENITH-CERT - SCRIPT DE DEDUPLICAÇÃO NO FIRESTORE               ");
  console.log("================================================================================");
  console.log(`Modo de Operação: ${isExecuteMode ? "EXECUÇÃO REAL (DELEÇÃO)" : "DRY-RUN (SIMULAÇÃO SEGURA)"}`);
  if (certArg) console.log(`Filtro por Certificação: ${certArg}`);
  console.log("--------------------------------------------------------------------------------\n");

  console.log("⏳ Lendo coleção 'questions' do Firestore...");
  let queryRef: admin.firestore.Query = db.collection("questions");
  if (certArg) {
    queryRef = queryRef.where("certification", "==", certArg);
  }

  const snapshot = await queryRef.get();
  const totalDocs = snapshot.size;
  console.log(`[OK] Total de documentos lidos: ${totalDocs}`);

  if (totalDocs === 0) {
    console.log("ℹ Nenhuma questão encontrada na coleção.");
    return;
  }

  // Agrupa documentos por chave de unicidade
  const groups = new Map<string, QuestionDoc[]>();

  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as QuestionDoc;
    data.id = docSnap.id;
    const key = getDedupKey(data);

    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(data);
  });

  const uniqueQuestionsCount = groups.size;
  let totalDuplicatesFound = 0;
  const docsToKeep: QuestionDoc[] = [];
  const docsToDelete: QuestionDoc[] = [];

  // Analisa cada grupo e elege o vencedor
  for (const [key, docs] of groups.entries()) {
    if (docs.length === 1) {
      docsToKeep.push(docs[0]);
      continue;
    }

    // Grupo com duplicatas: ordena por score decrescente
    docs.sort((a, b) => calculateQuestionScore(b) - calculateQuestionScore(a));

    const winner = docs[0];
    const duplicates = docs.slice(1);

    docsToKeep.push(winner);
    docsToDelete.push(...duplicates);
    totalDuplicatesFound += duplicates.length;
  }

  console.log("\nRESUMO DA ANÁLISE:");
  console.log(`  - Total de documentos no Firestore : ${totalDocs}`);
  console.log(`  - Questões únicas identificadas    : ${uniqueQuestionsCount}`);
  console.log(`  - Questões duplicadas a remover    : ${totalDuplicatesFound}`);
  console.log(`  - Total final após limpeza         : ${docsToKeep.length}`);

  if (totalDuplicatesFound === 0) {
    console.log("\nNenhuma questão duplicada encontrada! Seu banco de dados já está consistente.");
    return;
  }

  // Exibe amostras das duplicatas encontradas
  console.log("\nAMOSTRA DE QUESTÕES DUPLICADAS ENCONTRADAS (Primeiros 5 grupos):");
  let sampleCount = 0;
  for (const [key, docs] of groups.entries()) {
    if (docs.length <= 1) continue;
    sampleCount++;
    if (sampleCount > 5) break;

    const winner = docs[0];
    const duplicates = docs.slice(1);
    const qNum = winner.sourceQuestionNumber ? `#${winner.sourceQuestionNumber}` : "S/N";
    const textSnippet = (winner.questionText || "").slice(0, 60).replace(/\n/g, " ");

    console.log(`\n  Grupo [${winner.certification || 'CERT'}] Questão ${qNum}: "${textSnippet}..."`);
    console.log(`     MANTER -> ID: ${winner.id} | Validado: ${!!winner.verifiedByAdmin} | Score: ${calculateQuestionScore(winner)}`);
    duplicates.forEach((d) => {
      console.log(`     DELETAR -> ID: ${d.id} | Validado: ${!!d.verifiedByAdmin} | Score: ${calculateQuestionScore(d)}`);
    });
  }

  // --- Modo DRY RUN ---
  if (!isExecuteMode) {
    console.log("\n================================================================================");
    console.log("[MODO DRY-RUN CONCLUÍDO COM SUCESSO - NENHUM DADO FOI ALTERADO]");
    console.log("================================================================================");
    console.log("Para efetivar a remoção com segurança no Firestore:");
    console.log("  1. Um backup automático das duplicatas será gerado em .json antes de deletar.");
    console.log("  2. As deleções serão executadas em lotes atômicos.");
    console.log("\nExecute o comando abaixo para aplicar as mudanças:");
    console.log(`   npx tsx scripts/deduplicate-questions.ts --execute ${certArg ? `--cert=${certArg} ` : ""}${serviceAccountPath}\n`);
    return;
  }

  // --- Modo EXECUTE ---
  console.log("\n================================================================================");
  console.log("INICIANDO PROCESSO DE EXCLUSÃO SEGURA...");
  console.log("================================================================================");

  // 1. Cria Backup local antes de deletar
  const backupDir = path.resolve(process.cwd(), "backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFilename = `questions-duplicates-backup-${timestamp}.json`;
  const backupPath = path.join(backupDir, backupFilename);

  fs.writeFileSync(backupPath, JSON.stringify(docsToDelete, null, 2), "utf-8");
  console.log(`\n[BACKUP CRIADO] ${docsToDelete.length} documentos duplicados foram salvos em:`);
  console.log(`   ${backupPath}`);

  // 2. Deleção em lotes (Batches de até 400 docs para respeitar limite de 500 do Firestore)
  const batchSize = 400;
  const chunks: QuestionDoc[][] = [];
  for (let i = 0; i < docsToDelete.length; i += batchSize) {
    chunks.push(docsToDelete.slice(i, i + batchSize));
  }

  console.log(`\nRemovendo ${docsToDelete.length} duplicatas em ${chunks.length} lote(s)...`);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const batch = db.batch();

    chunk.forEach((doc) => {
      const docRef = db.collection("questions").doc(doc.id);
      batch.delete(docRef);
    });

    await batch.commit();
    console.log(`  [OK] Lote ${i + 1}/${chunks.length} excluído com sucesso (${chunk.length} documentos)`);
  }

  console.log("\nDEDUPLICAÇÃO CONCLUÍDA COM SUCESSO!");
  console.log(`  [OK] Total de documentos removidos: ${docsToDelete.length}`);
  console.log(`  [OK] Total de questões preservadas: ${docsToKeep.length}`);
  console.log(`  [OK] Backup de segurança disponível em: ${backupPath}\n`);
}

runDeduplication().catch((err) => {
  console.error("\n[ERRO] ERRO FATAL durante a deduplicação:", err);
  process.exit(1);
});
