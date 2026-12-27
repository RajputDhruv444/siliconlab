import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import Worker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController";
Object.assign(self, { MonacoEnvironment: { getWorker: () => new Worker() } });
monaco.languages.register({ id: "verilog" });
monaco.languages.setMonarchTokensProvider("verilog", {
  tokenizer: {
    root: [
      [/\/\/.*/, "comment"],
      [/\/\*/, "comment", "@comment"],
      [/"[^"]*"/, "string"],
      [/[\x60$]\w+/, "predefined"],
      [
        /\b(module|endmodule|begin|end|assign|always|initial|repeat|for|if|else|case|endcase|default|posedge|negedge|parameter|localparam|function|endfunction|generate|endgenerate|always_ff|always_comb)\b/,
        "keyword",
      ],
      [/\b(input|output|inout|wire|reg|logic|integer|int|signed)\b/, "type"],
      [/\d+('[bhdoBHDO][a-fA-F0-9xzXZ_]+)?/, "number"],
      [/[a-zA-Z_]\w*/, "identifier"],
      [/[&|^~+=!<>?:-]/, "operator"],
    ],
    comment: [
      [/\*\//, "comment", "@pop"],
      [/./, "comment"],
    ],
  },
});
monaco.editor.defineTheme("silicon", {
  base: "vs-dark",
  inherit: true,
  rules: [
    "keyword",
    "type",
    "number",
    "comment",
    "operator",
    "predefined",
    "string",
  ].map((token, i) => ({
    token,
    foreground: [
      "C99AFD",
      "77BDFF",
      "FFB67B",
      "778DA6",
      "61DACA",
      "F4BA77",
      "A6DC91",
    ][i],
  })),
  colors: {
    "editor.background": "#10151F",
    "editor.foreground": "#DCE5F1",
    "editorLineNumber.foreground": "#607088",
    "editor.lineHighlightBackground": "#171F2D",
    "editorCursor.foreground": "#4FE1BA",
  },
});
export function Editor({
  text,
  change,
  light,
}: {
  text: string;
  change: (s: string) => void;
  light: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ed = monaco.editor.create(el.current!, {
      value: text,
      language: "verilog",
      automaticLayout: true,
      fontSize: 14,
      lineHeight: 23,
      fontFamily: "'DejaVu Sans Mono', monospace",
      padding: { top: 16 },
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: "on",
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      folding: false,
      lineNumbersMinChars: 3,
      tabSize: 2,
      theme: light ? "vs" : "silicon",
    });
    const model = ed.getModel()!;
    ed.onDidChangeModelContent(() => change(ed.getValue()));
    return () => {
      ed.dispose();
      model.dispose();
    };
  }, []);
  useEffect(() => monaco.editor.setTheme(light ? "vs" : "silicon"), [light]);
  return <div ref={el} className="editor" />;
}
