export type TeacherPushMessage = { title: string; body: string; url: string; id?: string };
export function parsePushMessage(payload: unknown, origin: string): TeacherPushMessage | null;
