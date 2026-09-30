// scripts/upload-questions.js
// Uso: node (ou tsx) scripts/upload-questions.js questions-dp900.json [service-account.json]

import admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { questionSchema } from "../packages/shared/src/question-schemas.ts";

// --- 1. Inicializa o Admin SDK ---
const customCredentialPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  process.argv[3] ||
  (fs.existsSync(path.resolve(process.cwd(), "service-account.json")) ? "service-account.json" : null);

let db = null;

if (customCredentialPath && fs.existsSync(path.resolve(process.cwd(), customCredentialPath))) {
  const resolvedServicePath = path.resolve(process.cwd(), customCredentialPath);
  const serviceAccount = JSON.parse(fs.readFileSync(resolvedServicePath, "utf-8"));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id || "zenith-cert",
  });
  db = admin.firestore();
  console.log(`[Firebase Admin] Inicializado com chave externa: ${customCredentialPath}`);
} else {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.GCLOUD_PROJECT || "zenith-cert",
    });
    db = admin.firestore();
    console.log("[Firebase Admin] Inicializado com Application Default Credentials (ADC).");
  } catch (e) {
    console.warn("\n[AVISO] AVISO: Nenhuma credencial do Google Cloud detectada via ADC ou GOOGLE_APPLICATION_CREDENTIALS.");
    console.warn("O script executará apenas em modo de VALIDAÇÃO local.");
  }
}

// --- 2. Lê e valida o arquivo JSON usando o schema compartilhado ---
const filePath = process.argv[2];

if (!filePath) {
  console.error("[ERRO] Especifique o caminho do arquivo JSON de questões.");
  console.error("Uso: npx tsx scripts/upload-questions.js caminho/para/questions.json [service-account.json]");
  process.exit(1);
}

const resolvedFilePath = path.resolve(process.cwd(), filePath);

if (!fs.existsSync(resolvedFilePath)) {
  console.error(`[ERRO] Arquivo não encontrado: ${filePath}`);
  console.error("Uso: npx tsx scripts/upload-questions.js caminho/para/questions.json [service-account.json]");
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(resolvedFilePath, "utf-8"));

if (!Array.isArray(raw)) {
  console.error("[ERRO] O JSON precisa ser um array de questões.");
  process.exit(1);
}

const valid = [];
const invalid = [];

raw.forEach((q, i) => {
  const result = questionSchema.safeParse(q);
  if (result.success) {
    valid.push(result.data);
  } else {
    invalid.push({ index: i, source: q.sourceQuestionNumber, errors: result.error.issues });
  }
});

console.log(`\nValidação com Zod Schema Compartilhado (@zenith-cert/shared):`);
console.log(`  [OK] Válidas: ${valid.length} / ${raw.length}`);

if (invalid.length > 0) {
  console.log(`\n[ERRO] Inválidas: ${invalid.length}`);
  invalid.forEach(({ index, source, errors }) => {
    console.log(`\n[Questão índice ${index} (Questão #${source || 'N/A'})]`);
    errors.forEach((e) => console.log(`  - ${e.path.join(".")}: ${e.message}`));
  });
  console.log("\nCorrija o JSON e execute novamente. Nenhuma questão foi enviada ao Firestore.");
  process.exit(1);
}

// --- 3. Upload em batch (se Admin SDK estiver autenticado) ---
async function uploadInBatches(questions) {
  if (!db) {
    console.log("\n[OK] Todas as questões são válidas! Para fazer o upload ao Firestore, forneça 'service-account.json'.");
    return;
  }

  const chunks = [];
  for (let i = 0; i < questions.length; i += 500) {
    chunks.push(questions.slice(i, i + 500));
  }

  console.log(`\nIniciando upload de ${questions.length} questões em ${chunks.length} lote(s)...`);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const batch = db.batch();
    const collectionRef = db.collection("questions");

    chunk.forEach((question) => {
      // Usa ID determinístico para evitar duplicatas em uploads repetidos
      const docId =
        question.id ||
        (question.sourceQuestionNumber
          ? `${(question.certification || "cert").toLowerCase().replace(/[^a-z0-9]/g, "-")}_q${question.sourceQuestionNumber}`
          : undefined);

      const docRef = docId ? collectionRef.doc(docId) : collectionRef.doc();
      batch.set(
        docRef,
        {
          ...question,
          uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    });

    await batch.commit();
    console.log(`  [OK] Lote ${i + 1}/${chunks.length} gravado com sucesso (${chunk.length} docs)`);
  }

  console.log(`\nUpload concluído com sucesso! ${questions.length} questões gravadas.`);
}

uploadInBatches(valid).catch((err) => {
  console.error("[ERRO] Erro fatal durante o upload:", err);
  process.exit(1);
});
