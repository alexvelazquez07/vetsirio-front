import { Dialog as ChakraDialog, Portal } from "@chakra-ui/react"
import { CloseButton } from "./close-button"
import * as React from "react"

interface DialogContentProps extends ChakraDialog.ContentProps {
  portalled?: boolean
  portalRef?: React.RefObject<HTMLElement | null>
  backdrop?: boolean
}

/**
 * Contenedor de diálogo con comportamiento seguro en móvil.
 *
 * El positioner se limita al área realmente visible (`--vetsirio-vh`), no al
 * `100dvh` del layout: cuando el teclado en pantalla está abierto, `dvh` sigue
 * midiendo la ventana completa y el pie del formulario queda tapado. El alto
 * visible lo publica `useAltoVisible` desde `visualViewport`.
 *
 * El contenido nunca supera el área visible y puede desplazarse por dentro; los
 * cuerpos de diálogo heredan el scroll y los encabezados y pies quedan fijos.
 */
export const DialogContent = React.forwardRef<
  HTMLDivElement,
  DialogContentProps
>(function DialogContent(props, ref) {
  const {
    children,
    portalled = true,
    portalRef,
    backdrop = true,
    ...rest
  } = props

  return (
    <Portal disabled={!portalled} container={portalRef}>
      {backdrop && <ChakraDialog.Backdrop />}
      <ChakraDialog.Positioner
        top="var(--vetsirio-vt, 0px)"
        h="var(--vetsirio-vh, 100dvh)"
        alignItems="center"
        p={{ base: "3", sm: "4", md: "6" }}
        pb={{
          base: "max(0.75rem, env(safe-area-inset-bottom))",
          sm: "max(1rem, env(safe-area-inset-bottom))",
          md: "max(1.5rem, env(safe-area-inset-bottom))",
        }}
      >
        <ChakraDialog.Content
          ref={ref}
          maxH="100%"
          h="auto"
          my="0"
          overflowX="hidden"
          overflowY="auto"
          overscrollBehaviorY="contain"
          {...rest}
          asChild={false}
        >
          {children}
        </ChakraDialog.Content>
      </ChakraDialog.Positioner>
    </Portal>
  )
})

export const DialogCloseTrigger = React.forwardRef<
  HTMLButtonElement,
  ChakraDialog.CloseTriggerProps
>(function DialogCloseTrigger(props, ref) {
  return (
    <ChakraDialog.CloseTrigger
      position="absolute"
      top="2"
      insetEnd="2"
      {...props}
      asChild
    >
      <CloseButton size="md" ref={ref}>
        {props.children}
      </CloseButton>
    </ChakraDialog.CloseTrigger>
  )
})

/**
 * Encabezado fijo: no se encoge cuando el cuerpo necesita altura para el scroll.
 */
export const DialogHeader = React.forwardRef<
  HTMLDivElement,
  ChakraDialog.HeaderProps
>(function DialogHeader(props, ref) {
  return <ChakraDialog.Header ref={ref} flexShrink={0} {...props} />
})

/**
 * Cuerpo desplazable por defecto.
 *
 * `minH={0}` es lo que permite que un hijo flex se encoja por debajo de su
 * contenido; sin eso, el body empuja al pie fuera del diálogo en vez de
 * activar el scroll interno.
 */
export const DialogBody = React.forwardRef<
  HTMLDivElement,
  ChakraDialog.BodyProps
>(function DialogBody(props, ref) {
  return (
    <ChakraDialog.Body
      ref={ref}
      flex="1 1 auto"
      minH="0"
      overflowY="auto"
      overscrollBehaviorY="contain"
      {...props}
    />
  )
})

/**
 * Pie fijo que puede envolver sus botones en pantallas angostas.
 */
export const DialogFooter = React.forwardRef<
  HTMLDivElement,
  ChakraDialog.FooterProps
>(function DialogFooter(props, ref) {
  return (
    <ChakraDialog.Footer
      ref={ref}
      flexShrink={0}
      flexWrap="wrap"
      rowGap="2"
      {...props}
    />
  )
})

export const DialogRoot = ChakraDialog.Root
export const DialogBackdrop = ChakraDialog.Backdrop
export const DialogTitle = ChakraDialog.Title
export const DialogDescription = ChakraDialog.Description
export const DialogTrigger = ChakraDialog.Trigger
export const DialogActionTrigger = ChakraDialog.ActionTrigger
