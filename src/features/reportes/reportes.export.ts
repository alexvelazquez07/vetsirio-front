import { strToU8, zipSync } from "fflate";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";

import { formatMilesimas } from "@/lib/formato";

/**
 * Exportación de reportes.
 *
 * Mismo criterio que el resto del sistema: XLSX armado a mano con `fflate` y
 * PDF con `jsPDF` + `jspdf-autotable`. No se agrega una librería de Excel.
 *
 * En PDF los importes se escriben como "Gs." y no con "₲": jsPDF usa fuentes
 * WinAnsi y no tiene el glifo del guaraní, así que el símbolo saldría como un
 * cuadrado. En XLSX sí se usa el símbolo real porque el XML es UTF-8.
 */

export interface HojaExcel {
  nombre: string;
  encabezados: string[];
  filas: string[][];
}

function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function referenciaColumna(indice: number): string {
  let valor = indice + 1;
  let columna = "";

  while (valor > 0) {
    const resto = (valor - 1) % 26;
    columna = String.fromCharCode(65 + resto) + columna;
    valor = Math.floor((valor - 1) / 26);
  }

  return columna;
}

function nombreHojaValido(nombre: string, indice: number): string {
  const limpio = nombre.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31);
  return limpio || `Hoja ${indice + 1}`;
}

function hojaXml(hoja: HojaExcel): string {
  const filas = [hoja.encabezados, ...hoja.filas];
  const filasXml = filas
    .map((fila, indiceFila) => {
      const numeroFila = indiceFila + 1;
      const celdas = fila
        .map((valor, indiceColumna) => {
          const referencia = `${referenciaColumna(indiceColumna)}${numeroFila}`;
          return `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(
            valor ?? "",
          )}</t></is></c>`;
        })
        .join("");

      return `<row r="${numeroFila}">${celdas}</row>`;
    })
    .join("");

  const ultimaCelda = `${referenciaColumna(
    Math.max(0, hoja.encabezados.length - 1),
  )}${Math.max(1, filas.length)}`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${filasXml}</sheetData><autoFilter ref="A1:${ultimaCelda}"/></worksheet>`;
}

/** Genera un libro XLSX con una o más hojas. */
export function crearLibroExcel(hojas: HojaExcel[]): Uint8Array {
  const seguras = hojas.map((hoja, indice) => ({
    ...hoja,
    nombre: nombreHojaValido(hoja.nombre, indice),
  }));

  const contenidoTipos = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${seguras
    .map(
      (_, indice) =>
        `<Override PartName="/xl/worksheets/sheet${
          indice + 1
        }.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("")}</Types>`;

  const hojasWorkbook = seguras
    .map(
      (hoja, indice) =>
        `<sheet name="${escaparXml(hoja.nombre)}" sheetId="${
          indice + 1
        }" r:id="rId${indice + 1}"/>`,
    )
    .join("");

  const relacionesWorkbook = seguras
    .map(
      (_, indice) =>
        `<Relationship Id="rId${
          indice + 1
        }" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${
          indice + 1
        }.xml"/>`,
    )
    .join("");

  const archivos: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(contenidoTipos),
    "_rels/.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojasWorkbook}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relacionesWorkbook}</Relationships>`,
    ),
  };

  seguras.forEach((hoja, indice) => {
    archivos[`xl/worksheets/sheet${indice + 1}.xml`] = strToU8(hojaXml(hoja));
  });

  return zipSync(archivos);
}

function descargar(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(url);
}

export function descargarExcel(
  nombreArchivo: string,
  hojas: HojaExcel[],
): void {
  const archivo = crearLibroExcel(hojas);
  const contenido = new Uint8Array(archivo).buffer;

  descargar(
    new Blob([contenido], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    nombreArchivo.endsWith(".xlsx") ? nombreArchivo : `${nombreArchivo}.xlsx`,
  );
}

/** Importe para PDF: jsPDF no tiene el glifo del guaraní. */
export function montoPdf(valor: number | string | null | undefined): string {
  return `Gs. ${formatMilesimas(valor)}`;
}

export function descargarPdf({
  nombreArchivo,
  titulo,
  subtitulo,
  encabezados,
  filas,
  orientacion = "portrait",
}: {
  nombreArchivo: string;
  titulo: string;
  subtitulo?: string;
  encabezados: string[];
  filas: string[][];
  orientacion?: "portrait" | "landscape";
}): void {
  const documento = new jsPDF({ orientation: orientacion, format: "a4" });
  const margen = 14;

  documento.setFontSize(16);
  documento.text(titulo, margen, 18);

  documento.setFontSize(9);
  documento.setTextColor(90);
  documento.text(subtitulo ?? "", margen, 25);
  documento.setTextColor(0);

  autoTable(documento, {
    head: [encabezados],
    body: filas,
    startY: 31,
    styles: { fontSize: 7.5, cellPadding: 2.5 },
    headStyles: { fillColor: [37, 99, 82], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 246] },
    margin: { left: margen, right: margen },
  });

  const paginas = documento.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina += 1) {
    documento.setPage(pagina);
    documento.setFontSize(8);
    documento.setTextColor(120);
    documento.text(
      `Página ${pagina} de ${paginas}`,
      documento.internal.pageSize.getWidth() - margen,
      documento.internal.pageSize.getHeight() - 8,
      { align: "right" },
    );
  }

  documento.save(
    nombreArchivo.endsWith(".pdf") ? nombreArchivo : `${nombreArchivo}.pdf`,
  );
}

/** Fecha para el nombre del archivo: 2026-11-29. */
export function sufijoFecha(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}
