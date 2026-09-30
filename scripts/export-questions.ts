// scripts/export-questions.ts
//
// Script para baixar/exportar questões da coleção 'questions' do Firestore em JSON.
//
// USO:
//   Exportar todas as questões:
//     npx tsx scripts/export-questions.ts
//
//   Exportar filtrando por certificação:
//     npx tsx scripts/export-questions.ts --cert=DP-900
//     npx tsx scripts/export-questions.ts --cert=DP-700
//
//   Especificar arquivo de saída:
//     npx tsx scripts/export-questions.ts --cert=DP-900 --output=questions-dp900.json
//
//   Passar service-account customizada:
//     npx tsx scripts/export-questions.ts service-account.json --output=questions.json

import admin from "firebase-admin";
import fs from "fs";
import path from "path";

// --- Parse de Argumentos ---
const args = process.argv.slice(2);
const certArg = args.find((a) => a.startsWith("--cert="))?.replace("--cert=", "");
const outputArg = args.find((a) => a.startsWith("--output="))?.replace("--output=", "");
const positionalArgs = args.filter((a) => !a.startsWith("--"));
const serviceAccountPath = positionalArgs[0] || (fs.existsSync(path.resolve(process.cwd(), "service-account.json")) ? "service-account.json" : null);

// --- Inicialização do Firebase Admin ---
let db: admin.firestore.Firestore;

const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || serviceAccountPath;

if (credentialPath && fs.existsSync(path.resolve(process.cwd(), credentialPath))) {
  const resolvedPath = path.resolve(process.cwd(), credentialPath);
  const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, "utf-8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id || "zenith-cert",
  });
  db = admin.firestore();
  console.log(`[AUTH] [Firebase Admin] Conectado via credencial: ${credentialPath}`);
} else {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.GCLOUD_PROJECT || "zenith-cert",
    });
    db = admin.firestore();
    console.log(`[AUTH] [Firebase Admin] Conectado via ADC (Application Default Credentials)`);
  } catch (e) {
    console.error("[ERRO] Não foi possível inicializar o Firebase Admin. Forneça o arquivo service-account.json.");
    process.exit(1);
  }
}

async function exportQuestions() {
  console.log("================================================================================");
  console.log("             ZENITH-CERT - EXPORTAÇÃO DE QUESTÕES DO FIRESTORE               ");
  console.log("================================================================================");

  let query: admin.firestore.Query = db.collection("questions");

  if (certArg) {
    console.log(`Filtrando pela certificação: "${certArg}"`);
    query = query.where("certification", "==", certArg);
  } else {
    console.log(`Exportando todas as questões de todas as certificações...`);
  }

  console.log("\n⏳ Buscando documentos no Firestore...");
  const snapshot = await query.get();

  if (snapshot.empty) {
    console.log("[AVISO] Nenhuma questão encontrada no Firestore com os critérios especificados.");
    return;
  }

  console.log(`[OK] Total de questões encontradas: ${snapshot.size}`);

  const questions: any[] = [];
  const typeCounts: Record<string, number> = {};
  const certCounts: Record<string, number> = {};

  snapshot.docs.forEach((doc) => {
    const data = doc.data();
    
    // Tratamento de Timestamps para string ISO serializável
    const sanitized: Record<string, any> = {
      id: doc.id,
      ...data,
    };

    if (sanitized.uploadedAt && typeof sanitized.uploadedAt.toDate === "function") {
      sanitized.uploadedAt = sanitized.uploadedAt.toDate().toISOString();
    }
    if (sanitized.updatedAt && typeof sanitized.updatedAt.toDate === "function") {
      sanitized.updatedAt = sanitized.updatedAt.toDate().toISOString();
    }

    const type = sanitized.questionType || "unknown";
    const cert = sanitized.certification || "unknown";
    typeCounts[type] = (typeCounts[type] || 0) + 1;
    certCounts[cert] = (certCounts[cert] || 0) + 1;

    questions.push(sanitized);
  });

  // Ordenar de forma amigável (por sourceQuestionNumber ou por ID)
  questions.sort((a, b) => {
    if (a.sourceQuestionNumber != null && b.sourceQuestionNumber != null) {
      return a.sourceQuestionNumber - b.sourceQuestionNumber;
    }
    return (a.id || "").localeCompare(b.id || "");
  });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const defaultFilename = certArg
    ? `questions-${certArg.toLowerCase().replace(/[^a-z0-9]/g, "-")}-exported.json`
    : `questions-exported-${timestamp}.json`;

  const outputPath = path.resolve(process.cwd(), outputArg || defaultFilename);

  fs.writeFileSync(outputPath, JSON.stringify(questions, null, 2), "utf-8");

  console.log("\nDistribuição por Certificação:");
  Object.entries(certCounts).forEach(([cert, count]) => {
    console.log(`  - ${cert}: ${count} questões`);
  });

  console.log("\nDistribuição por Tipo de Questão:");
  Object.entries(typeCounts).forEach(([type, count]) => {
    console.log(`  - ${type}: ${count} questões`);
  });

  console.log(`\nArquivo salvo com sucesso em:\n  ${outputPath}`);
  console.log(`  Total de itens: ${questions.length}`);
}

exportQuestions().catch((err) => {
  console.error("[ERRO] Erro ao exportar questões:", err);
  process.exit(1);
});
