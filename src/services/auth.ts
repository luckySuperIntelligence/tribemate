/**
 * Phone verification. Runs in TEST MODE until Firebase is connected:
 * no SMS is sent and the code is always TEST_CODE.
 *
 * To go live: create a Firebase project (Blaze plan; Google bills per SMS after the
 * first 10 per day), enable Phone sign-in, add @react-native-firebase/auth with a
 * development build, then replace sendCode/confirmCode below.
 */
export const OTP_TEST_MODE = !process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
export const TEST_CODE = '123456';

export async function sendCode(fullNumber: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^\+\d{7,15}$/.test(fullNumber)) return { ok: false, error: 'Enter a valid mobile number.' };
  if (OTP_TEST_MODE) {
    await new Promise((r) => setTimeout(r, 600));
    return { ok: true };
  }
  return { ok: false, error: 'Firebase phone sign-in is not connected in this build yet.' };
}

export async function confirmCode(code: string): Promise<{ ok: boolean; error?: string }> {
  await new Promise((r) => setTimeout(r, 400));
  if (OTP_TEST_MODE) return code === TEST_CODE ? { ok: true } : { ok: false, error: 'That code is not right. Check it and try again.' };
  return { ok: false, error: 'Firebase phone sign-in is not connected in this build yet.' };
}
