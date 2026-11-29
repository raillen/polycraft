// O Vite injeta a versão do package.json no build. O fallback atende testes
// e ferramentas que importam este módulo fora do bundler.
declare const __APP_VERSION__: string | undefined;

export const appVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0-dev';
export const appStage = 'Alpha';
export const appVersionLabel = `${appStage} ${appVersion.replace(/-.*$/, '')}`;