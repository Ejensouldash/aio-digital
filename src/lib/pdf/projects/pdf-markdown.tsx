import React from "react"
import { Text, View, StyleSheet } from "@react-pdf/renderer"
import { pdfPalette } from "./pdf-utils"

const ACCENT = pdfPalette.indigo

const styles = StyleSheet.create({
  h1: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginTop: 4,
    marginBottom: 5,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: pdfPalette.border,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    marginBottom: 3.5,
  },
  headingBar: {
    width: 2.5,
    height: 9,
    backgroundColor: pdfPalette.navyDark,
    marginRight: 5,
    borderRadius: 1,
  },
  heading: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
  },
  paragraph: {
    fontSize: 7.5,
    color: pdfPalette.body,
    lineHeight: 1.45,
    marginBottom: 4,
  },
  callout: {
    borderLeftWidth: 3,
    borderLeftColor: pdfPalette.navyDark,
    backgroundColor: pdfPalette.bgCard,
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginVertical: 4,
    borderRadius: 2,
  },
  calloutText: {
    fontSize: 7.5,
    color: pdfPalette.navyDark,
    lineHeight: 1.45,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 3,
  },
  bulletCell: {
    width: 11,
    paddingTop: 3,
  },
  bullet: {
    width: 3.5,
    height: 3.5,
    backgroundColor: ACCENT,
    borderRadius: 0.6,
    transform: "rotate(45deg)",
    marginLeft: 1,
  },
  badgeCell: {
    width: 15,
  },
  badge: {
    width: 10,
    height: 10,
    backgroundColor: pdfPalette.navyDark,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 5.8,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
  },
  listText: {
    flex: 1,
    fontSize: 7.5,
    color: pdfPalette.body,
    lineHeight: 1.42,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: pdfPalette.border,
    borderRadius: 3,
    overflow: "hidden",
    marginVertical: 5,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: pdfPalette.navyDark,
    paddingVertical: 4,
    paddingHorizontal: 5,
  },
  tableHeaderCell: {
    flex: 1,
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.white,
    paddingHorizontal: 3,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    backgroundColor: pdfPalette.white,
  },
  tableRowAlt: {
    backgroundColor: pdfPalette.bgSubtle,
  },
  tableCell: {
    flex: 1,
    fontSize: 7,
    color: pdfPalette.body,
    paddingHorizontal: 3,
    lineHeight: 1.35,
  },
})

type Block =
  | { type: "h1"; text: string }
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "callout"; lines: string[] }
  | { type: "bullet"; text: string }
  | { type: "numbered"; num: string; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim())
}

function isSeparatorRow(line: string): boolean {
  const cleaned = line.trim().replace(/^\|/, "").replace(/\|$/, "")
  return /^[\s|:-]+$/.test(cleaned) && cleaned.includes("-")
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []
  let paragraph: string[] = []
  let i = 0

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join("\n") })
      paragraph = []
    }
  }

  while (i < lines.length) {
    const line = lines[i].trim()

    if (!line || /^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flushParagraph()
      i++
      continue
    }

    // GFM Table detection
    if (line.startsWith("|") && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      flushParagraph()
      const headers = parseTableRow(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[i]))
        i++
      }
      blocks.push({ type: "table", headers, rows })
      continue
    }

    // Blockquote callout
    if (line.startsWith(">")) {
      flushParagraph()
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""))
        i++
      }
      blocks.push({ type: "callout", lines: quoteLines })
      continue
    }

    const h1Match = line.match(/^#\s+(.*)$/)
    if (h1Match) {
      flushParagraph()
      blocks.push({ type: "h1", text: h1Match[1] })
      i++
      continue
    }

    const heading = line.match(/^#{2,6}\s+(.*)$/)
    if (heading) {
      flushParagraph()
      blocks.push({ type: "heading", text: heading[1] })
      i++
      continue
    }

    const bullet = line.match(/^[*\-•+]\s+(.*)$/)
    if (bullet) {
      flushParagraph()
      blocks.push({ type: "bullet", text: bullet[1] })
      i++
      continue
    }

    const numbered = line.match(/^(\d+)[.)]\s+(.*)$/)
    if (numbered) {
      flushParagraph()
      blocks.push({ type: "numbered", num: numbered[1], text: numbered[2] })
      i++
      continue
    }

    paragraph.push(line)
    i++
  }
  flushParagraph()

  return blocks
}

function cleanText(text: string): string {
  return text
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*([^*\s][^*]*)\*/g, "$1")
    .replace(/(^|\s)_([^_\s][^_]*)_(?=\s|$|[.,;:!?])/g, "$1$2")
    .replace(/\*/g, "")
}

function renderInline(text: string): React.ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|__[^_]+__)/g)
    .filter((part) => part.length > 0)
    .map((part, i) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/) || part.match(/^__([^_]+)__$/)
      if (bold) {
        return (
          <Text key={i} style={styles.bold}>
            {cleanText(bold[1])}
          </Text>
        )
      }
      return cleanText(part)
    })
}

/**
 * Corporate PDF Markdown renderer for @react-pdf/renderer.
 * Supports GFM tables, executive callout blockquotes, diamond bullets, and numbered badges.
 */
export function PdfMarkdown({ markdown }: { markdown: string }) {
  return (
    <>
      {parseBlocks(markdown).map((block, idx) => {
        switch (block.type) {
          case "h1":
            return (
              <Text key={idx} style={styles.h1}>
                {cleanText(block.text.replace(/\*\*/g, ""))}
              </Text>
            )
          case "heading":
            return (
              <View key={idx} style={styles.headingRow} wrap={false}>
                <View style={styles.headingBar} />
                <Text style={styles.heading}>
                  {cleanText(block.text.replace(/\*\*/g, ""))}
                </Text>
              </View>
            )
          case "callout":
            return (
              <View key={idx} style={styles.callout} wrap={false}>
                {block.lines.map((ln, lIdx) => (
                  <Text key={lIdx} style={styles.calloutText}>
                    {renderInline(ln)}
                  </Text>
                ))}
              </View>
            )
          case "table":
            return (
              <View key={idx} style={styles.table} wrap={false}>
                <View style={styles.tableHeader}>
                  {block.headers.map((h, hIdx) => (
                    <Text
                      key={hIdx}
                      style={[
                        styles.tableHeaderCell,
                        hIdx === 0 && block.headers.length === 2 ? { flex: 0.7 } : {},
                      ]}
                    >
                      {cleanText(h)}
                    </Text>
                  ))}
                </View>
                {block.rows.map((row, rIdx) => (
                  <View
                    key={rIdx}
                    style={[styles.tableRow, rIdx % 2 === 1 ? styles.tableRowAlt : {}]}
                  >
                    {block.headers.map((_, cIdx) => (
                      <Text
                        key={cIdx}
                        style={[
                          styles.tableCell,
                          cIdx === 0 && block.headers.length === 2
                            ? { flex: 0.7, fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }
                            : {},
                        ]}
                      >
                        {renderInline(row[cIdx] || "-")}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )
          case "bullet":
            return (
              <View key={idx} style={styles.listRow} wrap={false}>
                <View style={styles.bulletCell}>
                  <View style={styles.bullet} />
                </View>
                <Text style={styles.listText}>{renderInline(block.text)}</Text>
              </View>
            )
          case "numbered":
            return (
              <View key={idx} style={styles.listRow} wrap={false}>
                <View style={styles.badgeCell}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{block.num}</Text>
                  </View>
                </View>
                <Text style={styles.listText}>{renderInline(block.text)}</Text>
              </View>
            )
          default:
            return (
              <Text key={idx} style={styles.paragraph}>
                {renderInline(block.text)}
              </Text>
            )
        }
      })}
    </>
  )
}
