
import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export async function isAdminSessionValid(): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret) {
    console.error("ADMIN_SESSION_SECRET is missing.");
    return false;
  }

  const cookieStore = await cookies();
  const cookieValue = cookieStore.get("gogreen_admin_demo")?.value;

  if (!cookieValue) {
    return false;
  }

  const parts = cookieValue.split(":");

  if (parts.length !== 3) {
    return false;
  }

  const [role, expires, suppliedSignature] = parts;

  if (
    role !== "admin" ||
    !/^\d+$/.test(expires) ||
    !/^[a-f0-9]{64}$/i.test(suppliedSignature) ||
    Number(expires) <= Date.now()
  ) {
    return false;
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(`${role}:${expires}`)
    .digest();

  const supplied = Buffer.from(suppliedSignature, "hex");

  return (
    expectedSignature.length === supplied.length &&
    timingSafeEqual(expectedSignature, supplied)
  );
}
