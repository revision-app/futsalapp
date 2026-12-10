import packageJson from "../../package.json";

/** 画面に出すアプリ名 */
export const APP_NAME = "REVISION App";

/**
 * 画面に出すバージョン。package.json の version（例: 1.0.0）から作る。
 * 末尾が .0 の修正版番号は省いて「1.0」のように出す（1.0.1 なら「1.0.1」）。
 */
export const APP_VERSION = packageJson.version.replace(/^(\d+\.\d+)\.0$/, "$1");
