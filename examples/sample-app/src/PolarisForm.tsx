// Polaris web components で作った画面の見本。部品の文字や入力欄は Shadow DOM の中に描かれる
import type { DetailedHTMLProps, HTMLAttributes } from "react";

type El = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & Record<string, unknown>;
declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "s-page": El;
      "s-section": El;
      "s-text-field": El;
      "s-button": El;
    }
  }
}

export function PolarisForm() {
  return (
    <s-page heading="お知らせの帯">
      <s-section>
        <s-text-field label="帯に出す文" name="message" />
        <s-button variant="primary" onClick={() => window.shopify.toast.show("保存しました")}>
          保存する
        </s-button>
      </s-section>
    </s-page>
  );
}
