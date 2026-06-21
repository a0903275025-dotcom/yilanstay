// 臨時/安全的模組宣告，供 TypeScript 無法找到第三方套件型別時使用。
// 如果你之後安裝了對應的型別套件（或套件本身包含型別），可以移除此檔案。

declare module "react-markdown" {
  import { ComponentType } from "react";
  const ReactMarkdown: ComponentType<any>;
  export default ReactMarkdown;
}

declare module "remark-gfm" {
  const remarkGfm: any;
  export default remarkGfm;
}
