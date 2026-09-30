// scripts/set-admin-claim.ts
//
// Utilitário para gerenciar Custom Claims de Administrador no Firebase Auth.
// Uso:
//   Definir Admin:
//     npx tsx scripts/set-admin-claim.ts --email=usuario@exemplo.com --admin=true
//     npx tsx scripts/set-admin-claim.ts --uid=USER_UID --admin=true
//
//   Remover Admin:
//     npx tsx scripts/set-admin-claim.ts --email=usuario@exemplo.com --admin=false
//
//   Consultar Claims:
//     npx tsx scripts/set-admin-claim.ts --email=usuario@exemplo.com --check

import fs from "fs";
import path from "path";
import { initializeApp, getApps, cert, applicationDefault } from "firebase-admin/app";
import { getAuth, type UserRecord } from "firebase-admin/auth";

const args = process.argv.slice(2);
const emailArg = args.find((a) => a.startsWith("--email="))?.replace("--email=", "");
const uidArg = args.find((a) => a.startsWith("--uid="))?.replace("--uid=", "");
const setAdminArg = args.find((a) => a.startsWith("--admin="))?.replace("--admin=", "");
const keyArg = args.find((a) => a.startsWith("--key="))?.replace("--key=", "");
const isCheckOnly = args.includes("--check") || args.includes("--list");

const customCredentialPath = keyArg || process.env.GOOGLE_APPLICATION_CREDENTIALS || args.find((a) => a.endsWith(".json"));

if (!emailArg && !uidArg) {
  console.error("[ERRO] Especifique o usuário via --email=usuario@exemplo.com ou --uid=USER_UID");
  console.error("Uso: npx tsx scripts/set-admin-claim.ts --email=usuario@exemplo.com --admin=true [--key=service-account.json]");
  process.exit(1);
}

if (getApps().length === 0) {
  if (customCredentialPath && fs.existsSync(path.resolve(process.cwd(), customCredentialPath))) {
    const resolvedPath = path.resolve(process.cwd(), customCredentialPath);
    const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, "utf-8"));
    initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || "zenith-cert",
    });
    console.log(`[Firebase Admin] Inicializado com chave externa: ${customCredentialPath}`);
  } else {
    try {
      initializeApp({
        credential: applicationDefault(),
        projectId: process.env.GCLOUD_PROJECT || "zenith-cert",
      });
      console.log("[Firebase Admin] Inicializado com Application Default Credentials (ADC).");
    } catch (e: any) {
      console.error("[ERRO] Falha ao autenticar com Application Default Credentials (ADC) ou chave JSON.");
      console.error("Forneça a chave com --key=service-account.json ou execute 'gcloud auth application-default login'.");
      process.exit(1);
    }
  }
}

const auth = getAuth();

async function run() {
  let user: UserRecord;

  if (uidArg) {
    user = await auth.getUser(uidArg);
  } else {
    user = await auth.getUserByEmail(emailArg!);
  }

  console.log(`\nUsuário Encontrado:`);
  console.log(`   UID: ${user.uid}`);
  console.log(`   E-mail: ${user.email}`);
  console.log(`   E-mail Verificado: ${user.emailVerified}`);
  console.log(`   Custom Claims Atuais:`, user.customClaims || {});

  if (isCheckOnly) {
    return;
  }

  if (setAdminArg !== undefined) {
    const shouldBeAdmin = setAdminArg === "true" || setAdminArg === "1";
    const existingClaims = user.customClaims || {};

    const updatedClaims = {
      ...existingClaims,
      admin: shouldBeAdmin,
      role: shouldBeAdmin ? "admin" : "user",
    };

    if (!shouldBeAdmin) {
      delete updatedClaims.admin;
      delete updatedClaims.role;
    }

    await auth.setCustomUserClaims(user.uid, Object.keys(updatedClaims).length > 0 ? updatedClaims : null);

    console.log(`\n[OK] Custom Claims atualizadas com sucesso!`);
    console.log(`   Admin Ativo: ${shouldBeAdmin}`);
    console.log(`   Novas Claims:`, updatedClaims);
    console.log(`\n[AVISO] O usuário precisará fazer novo login ou chamar getIdToken(true) para atualizar a sessão.`);
  }
}

run().catch((err) => {
  console.error("[ERRO] Erro ao processar Custom Claims:", err.message);
  process.exit(1);
});
