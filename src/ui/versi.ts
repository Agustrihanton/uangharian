// Nomor versi aplikasi (package.json `version`), ditanam saat build lewat `env` di next.config.ts.
export const VERSI_APLIKASI: string = process.env.VERSI_APLIKASI ?? '0.0.0';
