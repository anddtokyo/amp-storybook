// 決まった幅で描く画面（管理画面）を、iframe の幅に合わせて縮めて見せる。
//
// 中は width のまま描き、ページ全体（html 要素）に CSS の zoom をかける。
// transform: scale と違い、body 直下に出るダイアログ（portal）も一緒に縮み、
// getBoundingClientRect も縮んだあとの値を返す。iframe が width より広いときは縮めない（拡大はしない）。

/** 幅合わせを始める。戻り値を呼ぶと元に戻す */
export function fitToWidth(width: number, win: Window = window): () => void {
  const doc = win.document.documentElement;
  const fit = () => {
    const scale = Math.min(1, win.innerWidth / width);
    if (scale === 1) doc.style.removeProperty("zoom");
    else doc.style.setProperty("zoom", String(scale));
  };
  fit();
  win.addEventListener("resize", fit);
  return () => {
    win.removeEventListener("resize", fit);
    doc.style.removeProperty("zoom");
  };
}

/** 今の縮み具合。紙芝居の帯や枠は、これで割り戻して元の大きさで出す */
export function pageZoom(doc: Document) {
  return parseFloat(doc.documentElement.style.getPropertyValue("zoom")) || 1;
}
