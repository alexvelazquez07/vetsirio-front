import { Button, Flex, Text } from "@chakra-ui/react";
import { FileSpreadsheet, FileText } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Encabezado interno de una pestaña de reportes.
 *
 * La página ya tiene su `PageHeader`; esto separa cada reporte dentro de la
 * misma pantalla y deja las acciones de exportación alineadas a la derecha.
 */
export function TituloSeccion({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <Flex
      align={{ base: "flex-start", md: "center" }}
      justify="space-between"
      gap="3"
      mb="4"
      direction={{ base: "column", md: "row" }}
    >
      <Flex direction="column" gap="0.5" minW="0">
        <Text fontWeight="semibold" color="ink.900" fontSize="md">
          {titulo}
        </Text>
        {descripcion && (
          <Text fontSize="xs" color="ink.500">
            {descripcion}
          </Text>
        )}
      </Flex>
      {acciones && (
        <Flex gap="2" flexShrink={0} wrap="wrap">
          {acciones}
        </Flex>
      )}
    </Flex>
  );
}

/** Botones de exportación. Sólo se muestran si el rol tiene `panel.exportar`. */
export function BotonesExportar({
  onExcel,
  onPdf,
  deshabilitado = false,
}: {
  onExcel: () => void;
  onPdf: () => void;
  deshabilitado?: boolean;
}) {
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={onExcel}
        disabled={deshabilitado}
      >
        <FileSpreadsheet size={14} /> Excel
      </Button>
      <Button size="sm" variant="outline" onClick={onPdf} disabled={deshabilitado}>
        <FileText size={14} /> PDF
      </Button>
    </>
  );
}
