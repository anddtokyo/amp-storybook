// 「今日」を固定して、見るたび・撮るたびに同じ画面にする。
// new Date() と Date.now() が決まった時刻を返す。引数つきの new Date("2026-12-20") などはそのまま。

let RealDate: DateConstructor | undefined;

export function installFixedNow(iso: string) {
  const fixed = new Date(iso).getTime();
  if (Number.isNaN(fixed)) throw new Error(`installFixedNow: 日時として読めない: ${iso}`);
  RealDate ??= globalThis.Date;
  const Base = RealDate;
  class FixedDate extends Base {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(fixed);
      // @ts-expect-error Date の引数をそのまま渡す
      else super(...args);
    }
    static now() {
      return fixed;
    }
  }
  globalThis.Date = FixedDate as DateConstructor;
}

/** 固定をやめて、本物の時計に戻す */
export function uninstallFixedNow() {
  if (RealDate) globalThis.Date = RealDate;
}
