// scripts/import-questions.ts
//
// Script de importação em massa (bulk import) de questões para o Firestore.
// Grava diretamente na collection 'questions' usando o 'id' pré-calculado de cada questão
// como Document ID, com sobrescrita total (overwrite) e validação prévia rigorosa.
//
// USO:
//   npx tsx scripts/import-questions.ts ./dp700-questions.json
//   npx tsx scripts/import-questions.ts /caminho/absoluto/questions.json
//   npx tsx scripts/import-questions.ts ./questions.json [service-account.json]

import admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { questionSchema, type Question } from "../packages/shared/src/question-schemas.ts";

// --- Configuração e Inicialização do Firebase Admin ---
const args = process.argv.slice(2);
const positionalArgs = args.filter((a) => !a.startsWith("--"));
const filePath = positionalArgs[0];
const customCredentialPath = positionalArgs[1] || process.env.GOOGLE_APPLICATION_CREDENTIALS || (fs.existsSync(path.resolve(process.cwd(), "service-account.json")) ? "service-account.json" : null);

if (!filePath) {
  console.error("[ERRO] Erro: Caminho do arquivo JSON de questões não informado.");
  console.error("\nUso:");
  console.error("  npx tsx scripts/import-questions.ts <caminho/para/arquivo.json> [service-account.json]");
  process.exit(1);
}

let db: admin.firestore.Firestore;

if (customCredentialPath && fs.existsSync(path.resolve(process.cwd(), customCredentialPath))) {
  const resolvedServicePath = path.resolve(process.cwd(), customCredentialPath);
  const serviceAccount = JSON.parse(fs.readFileSync(resolvedServicePath, "utf-8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id || "zenith-cert",
  });
  db = admin.firestore();
  console.log(`[AUTH] [Firebase Admin] Conectado via credencial: ${customCredentialPath}`);
} else {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.GCLOUD_PROJECT || "zenith-cert",
    });
    db = admin.firestore();
    console.log("[AUTH] [Firebase Admin] Conectado via Application Default Credentials (ADC).");
  } catch (e) {
    console.error("[ERRO] Não foi possível inicializar o Firebase Admin. Certifique-se de que 'service-account.json' está presente.");
    process.exit(1);
  }
}

async function main() {
  console.log("================================================================================");
  console.log("             ZENITH-CERT - BULK IMPORT DE QUESTÕES NO FIRESTORE              ");
  console.log("================================================================================");

  // ---------------------------------------------------------------------------
  // FASE 1: Leitura e Parse do JSON
  // ---------------------------------------------------------------------------
  console.log(`\n[Fase 1/4] Lendo arquivo: ${filePath}`);
  const resolvedFilePath = path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(resolvedFilePath)) {
    console.error(`[ERRO] [Fase 1] Arquivo não encontrado no caminho: ${resolvedFilePath}`);
    process.exit(1);
  }

  let rawContent: string;
  try {
    rawContent = fs.readFileSync(resolvedFilePath, "utf-8");
  } catch (err: any) {
    console.error(`[ERRO] [Fase 1] Erro ao ler arquivo do disco: ${err.message}`);
    process.exit(1);
  }

  let rawData: unknown;
  try {
    rawData = JSON.parse(rawContent);
  } catch (err: any) {
    console.error(`[ERRO] [Fase 1] Falha no parse do JSON: ${err.message}`);
    process.exit(1);
  }

  if (!Array.isArray(rawData)) {
    console.error("[ERRO] [Fase 1] O conteúdo do JSON deve ser obrigatoriamente um array de questões.");
    process.exit(1);
  }

  console.log(`[OK] [Fase 1] JSON lido com sucesso. Total de registros brutos: ${rawData.length}`);

  if (rawData.length === 0) {
    console.log("[AVISO] [Fase 1] O array de questões está vazio. Nenhuma ação a executar.");
    process.exit(0);
  }

  // ---------------------------------------------------------------------------
  // FASE 2: Validação Prévia Rigorosa (Bloqueia 100% da escrita em caso de falha)
  // ---------------------------------------------------------------------------
  console.log("\n[Fase 2/4] Executando validação prévia completa de todos os itens...");

  interface ItemValidationError {
    index: number;
    id?: string;
    sourceQuestionNumber?: number;
    errors: string[];
  }

  const validationErrors: ItemValidationError[] = [];
  const seenIds = new Map<string, number>(); // ID -> primeiro índice onde apareceu
  const validatedQuestions: Array<Question & { id: string }> = [];

  rawData.forEach((item: any, index: number) => {
    const itemErrors: string[] = [];
    const sourceNum = item && typeof item === "object" ? item.sourceQuestionNumber : undefined;

    // 2.1. Checagem estrita de ID (específica do script de import)
    if (!item || typeof item !== "object") {
      itemErrors.push("O item não é um objeto JSON válido.");
    } else if (typeof item.id !== "string" || item.id.trim().length === 0) {
      itemErrors.push("Campo 'id' pré-calculado é obrigatório e deve ser uma string não-vazia.");
    } else {
      const cleanId = item.id.trim();

      // 2.2. Checagem de ID duplicado dentro do próprio arquivo
      if (seenIds.has(cleanId)) {
        const firstIndex = seenIds.get(cleanId)!;
        itemErrors.push(
          `ID duplicado no arquivo: '${cleanId}' já foi definido no índice ${firstIndex}. Cada documento deve ter ID único.`
        );
      } else {
        seenIds.set(cleanId, index);
      }
    }

    // 2.3. Validação do Zod Schema Compartilhado (@zenith-cert/shared)
    const parseResult = questionSchema.safeParse(item);
    if (!parseResult.success) {
      parseResult.error.issues.forEach((issue) => {
        const fieldPath = issue.path.join(".") || "_general";
        itemErrors.push(`[Schema Zod] Campo '${fieldPath}': ${issue.message}`);
      });
    }

    if (itemErrors.length > 0) {
      validationErrors.push({
        index,
        id: item && typeof item.id === "string" ? item.id : undefined,
        sourceQuestionNumber: sourceNum,
        errors: itemErrors,
      });
    } else {
      validatedQuestions.push(parseResult.data as Question & { id: string });
    }
  });

  if (validationErrors.length > 0) {
    console.error(`\n[ERRO] [Fase 2] Falha na validação prévia: ${validationErrors.length} de ${rawData.length} itens contêm erros.`);
    console.error("[BLOQUEADO] NENHUM DOCUMENTO FOI ESCRITO NO FIRESTORE.\n");
    console.error("Relatório detalhado de inconsistências:");

    validationErrors.forEach(({ index, id, sourceQuestionNumber, errors }) => {
      const idLabel = id ? `ID: "${id}"` : "ID: <ausente/inválido>";
      const sourceLabel = sourceQuestionNumber != null ? ` | Questão #${sourceQuestionNumber}` : "";
      console.error(`\n  [ERRO] Item [Índice ${index}] (${idLabel}${sourceLabel}):`);
      errors.forEach((err) => console.error(`     • ${err}`));
    });

    console.error("\nCorrija as inconsistências no arquivo JSON de entrada e execute o script novamente.");
    process.exit(1);
  }

  console.log(`[OK] [Fase 2] 100% dos ${validatedQuestions.length} itens validados com sucesso pelo Zod schema e regras de ID.`);

  // ---------------------------------------------------------------------------
  // FASE 3: Consulta Prévia de IDs Existentes (Para relatório de Overwrite)
  // ---------------------------------------------------------------------------
  console.log("\n[Fase 3/4] Mapeando documentos existentes no Firestore para detecção de sobrescritas...");

  const existingDocIds = new Set<string>();
  try {
    // Busca apenas as referências/IDs para máxima eficiência de rede/custo
    const existingDocsSnapshot = await db.collection("questions").select().get();
    existingDocsSnapshot.docs.forEach((doc) => existingDocIds.add(doc.id));
    console.log(`[OK] [Fase 3] Total de documentos atualmente na collection 'questions': ${existingDocIds.size}`);
  } catch (err: any) {
    console.warn(`[AVISO] [Fase 3] Não foi possível pré-carregar lista de IDs existentes (${err.message}). Prosseguindo com a escrita.`);
  }

  const overwrittenIds: string[] = [];
  const newCreatedIds: string[] = [];

  validatedQuestions.forEach((q) => {
    if (existingDocIds.has(q.id)) {
      overwrittenIds.push(q.id);
    } else {
      newCreatedIds.push(q.id);
    }
  });

  // ---------------------------------------------------------------------------
  // FASE 4: Escrita em Batches Sequenciais (Chunk de 400 docs)
  // ---------------------------------------------------------------------------
  const CHUNK_SIZE = 400;
  const chunks: Array<Array<Question & { id: string }>> = [];
  for (let i = 0; i < validatedQuestions.length; i += CHUNK_SIZE) {
    chunks.push(validatedQuestions.slice(i, i + CHUNK_SIZE));
  }

  console.log(`\n[Fase 4/4] Iniciando gravação em ${chunks.length} lote(s) de até ${CHUNK_SIZE} documentos (sem merge, overwrite total)...`);

  const committedBatches: Array<{
    batchNumber: number;
    count: number;
    firstSourceNumber?: number;
    lastSourceNumber?: number;
    firstId: string;
    lastId: string;
  }> = [];

  let totalWritten = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const batch = db.batch();
    const collectionRef = db.collection("questions");

    chunk.forEach((question) => {
      const docRef = collectionRef.doc(question.id);
      
      const payload: Record<string, any> = {
        ...question,
        uploadedAt: question.uploadedAt || admin.firestore.FieldValue.serverTimestamp(),
      };

      // Overwrite total: batch.set sem { merge: true }
      batch.set(docRef, payload);
    });

    try {
      await batch.commit();
      totalWritten += chunk.length;

      const firstItem = chunk[0];
      const lastItem = chunk[chunk.length - 1];

      committedBatches.push({
        batchNumber: i + 1,
        count: chunk.length,
        firstSourceNumber: firstItem.sourceQuestionNumber,
        lastSourceNumber: lastItem.sourceQuestionNumber,
        firstId: firstItem.id,
        lastId: lastItem.id,
      });

      console.log(
        `  [OK] Lote ${i + 1}/${chunks.length} persistido com sucesso (${chunk.length} docs | IDs: ${firstItem.id} ... ${lastItem.id})`
      );
    } catch (err: any) {
      console.error(`\n[ERRO] ERRO FATAL durante a gravação do Lote ${i + 1}/${chunks.length}: ${err.message}`);
      console.error("\n[AVISO] RESUMO DE FALHA E DOCUMENTOS PERSISTIDOS ATÉ O ERRO:");
      console.error(`  - Total de documentos gravados antes da falha: ${totalWritten}`);
      
      if (committedBatches.length > 0) {
        console.error("  - Lotes gravados com sucesso:");
        committedBatches.forEach((b) => {
          const sourceRange =
            b.firstSourceNumber != null && b.lastSourceNumber != null
              ? ` (Questões #${b.firstSourceNumber} até #${b.lastSourceNumber})`
              : "";
          console.error(`     • Lote ${b.batchNumber}: ${b.count} docs [${b.firstId} → ${b.lastId}]${sourceRange}`);
        });
      } else {
        console.error("  - Nenhum lote foi persistido antes da falha.");
      }

      console.error(`  - Lote com falha: Lote ${i + 1} (contendo ${chunk.length} documentos a partir do ID '${chunk[0].id}')`);
      process.exit(1);
    }
  }

  // ---------------------------------------------------------------------------
  // LOG FINAL DE SUCESSO
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log("             BULK IMPORT CONCLUÍDO COM SUCESSO!                             ");
  console.log("================================================================================");
  console.log(`Total de documentos no arquivo de entrada : ${validatedQuestions.length}`);
  console.log(`[OK] Total de documentos gravados no Firestore : ${totalWritten}`);
  console.log(`[NOVO] Novos documentos inseridos                : ${newCreatedIds.length}`);
  console.log(`Documentos existentes sobrescritos (overwrite): ${overwrittenIds.length}`);

  if (overwrittenIds.length > 0) {
    console.log("\nDetalhe dos Document IDs sobrescritos:");
    if (overwrittenIds.length <= 50) {
      overwrittenIds.forEach((id) => console.log(`   - ${id}`));
    } else {
      overwrittenIds.slice(0, 50).forEach((id) => console.log(`   - ${id}`));
      console.log(`   ... e mais ${overwrittenIds.length - 50} IDs sobrescritos.`);
    }
  }

  console.log("\nOperação finalizada com sucesso.\n");
}

main().catch((err) => {
  console.error("[ERRO] Erro inesperado:", err);
  process.exit(1);
});
