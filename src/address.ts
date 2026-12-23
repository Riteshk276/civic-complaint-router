export const validProjectId = (value: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
export const validShareToken = (value: string) => /^[a-f0-9]{64}$/.test(value);
