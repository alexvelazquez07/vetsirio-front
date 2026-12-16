import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BadgeDollarSign,
  Banknote,
  BedDouble,
  Boxes,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  HeartPulse,
  Home,
  MessageSquarePlus,
  PackagePlus,
  PawPrint,
  Receipt,
  Scissors,
  Settings,
  Sparkles,
  Stethoscope,
  Store,
  Syringe,
  Truck,
  UserCog,
  UserSquare2,
  Users,
} from "lucide-react";

export interface ModuloInfo {
  nombre: string;
  icono: LucideIcon;
  descripcion: string;
  quePuedesHacer: string[];
  porQueTeConviene: string[];
}

export interface GrupoInfo {
  id: string;
  etiqueta: string;
  icono: LucideIcon;
  modulos: ModuloInfo[];
}

/**
 * Contenido de la pantalla pública "Más información".
 *
 * Sigue la misma agrupación que el menú de la aplicación (`src/routes/menu.ts`)
 * para que lo que se cuenta acá coincida con lo que la persona encuentra al
 * ingresar. Si se agrega o cambia un módulo del menú, conviene actualizar esta
 * lista también.
 */
export const GRUPOS_INFO: GrupoInfo[] = [
  {
    id: "general",
    etiqueta: "General",
    icono: Home,
    modulos: [
      {
        nombre: "Inicio",
        icono: Home,
        descripcion:
          "Tu panel general reúne lo más importante del día en una sola vista.",
        quePuedesHacer: [
          "Ver la agenda de hoy y el estado de la caja al instante.",
          "Consultar las últimas facturas emitidas y su situación.",
          "Recibir alertas de productos por vencer en el inventario.",
        ],
        porQueTeConviene: [
          "Empezás el día sabiendo qué necesita atención, sin abrir varias pantallas.",
          "Detectás vencimientos y pendientes antes de que se conviertan en problemas.",
        ],
      },
      {
        nombre: "Agenda",
        icono: CalendarDays,
        descripcion:
          "Organizá los turnos del equipo y atendé a cada paciente a tiempo.",
        quePuedesHacer: [
          "Ver la agenda por día, semana o mes.",
          "Gestionar los estados de cada cita y los motivos de consulta con colores.",
          "Crear y personalizar los motivos de agenda según tu veterinaria.",
        ],
        porQueTeConviene: [
          "Evitás turnos superpuestos y huecos en la atención.",
          "Todo el equipo trabaja con la misma agenda actualizada.",
        ],
      },
    ],
  },
  {
    id: "atencion",
    etiqueta: "Atención al cliente",
    icono: UserSquare2,
    modulos: [
      {
        nombre: "Clientes",
        icono: Users,
        descripcion:
          "Dueños de las mascotas que atiende tu veterinaria, con sus datos de contacto ordenados.",
        quePuedesHacer: [
          "Registrar nombre, documento, RUC, teléfono, WhatsApp, correo y dirección.",
          "Buscar clientes por nombre, documento o teléfono.",
          "Ver las mascotas asociadas y mantener el contacto activo o inactivo.",
        ],
        porQueTeConviene: [
          "Encontrás al responsable en segundos, en mostrador o por teléfono.",
          "Centralizás los datos de contacto para avisos, cobros y seguimiento.",
        ],
      },
      {
        nombre: "Gestión de Pacientes",
        icono: PawPrint,
        descripcion:
          "Centraliza toda la información clínica de cada mascota en un solo lugar.",
        quePuedesHacer: [
          "Ficha completa con especie, raza, peso, alergias y antecedentes.",
          "Alertas de recordatorios clínicos y próximos controles.",
          "Búsqueda rápida por nombre, cliente o identificador.",
        ],
        porQueTeConviene: [
          "Evitás perder información importante entre papeles o sistemas dispersos.",
          "Te permite tomar decisiones rápidas durante la consulta.",
        ],
      },
      {
        nombre: "Consultas",
        icono: Stethoscope,
        descripcion:
          "Historia clínica por paciente: síntomas, evaluación, diagnósticos, recetas y estudios adjuntos.",
        quePuedesHacer: [
          "Registrar motivo de consulta, síntomas, examen físico y signos vitales.",
          "Documentar diagnóstico, tratamiento indicado y observaciones de seguimiento.",
          "Adjuntar recetas, prescripciones, archivos y estudios a cada atención.",
        ],
        porQueTeConviene: [
          "Cada consulta queda documentada y disponible para la próxima atención.",
          "Menos búsqueda en papeles y más tiempo para el paciente.",
        ],
      },
    ],
  },
  {
    id: "clinico",
    etiqueta: "Clínico",
    icono: HeartPulse,
    modulos: [
      {
        nombre: "Vacunaciones",
        icono: Syringe,
        descripcion:
          "Registro de vacunas aplicadas, lotes, certificados y próximas dosis.",
        quePuedesHacer: [
          "Cargar vacuna, fecha, vía de administración y número de lote.",
          "Controlar el vencimiento del lote y adjuntar el certificado.",
          "Dar seguimiento a la próxima dosis con avisos de vencimiento y proximidad.",
        ],
        porQueTeConviene: [
          "Tenés el historial de vacunación de cada mascota al día.",
          "Podés respaldar cada aplicación con su certificado y trazabilidad de lote.",
        ],
      },
      {
        nombre: "Tratamientos",
        icono: ClipboardList,
        descripcion:
          "Seguimiento de tratamientos, fechas y esquema de dosis.",
        quePuedesHacer: [
          "Registrar nombre, descripción, inicio, fin previsto y fin real.",
          "Programar y controlar las dosis administradas de cada tratamiento.",
          "Cerrar tratamientos con confirmación cuando llegan a su fin.",
        ],
        porQueTeConviene: [
          "Ningún paciente queda con dosis pendientes por olvido.",
          "El equipo sabe en qué punto está cada tratamiento sin preguntar.",
        ],
      },
      {
        nombre: "Hospedaje",
        icono: BedDouble,
        descripcion:
          "Internaciones, postoperatorios y estadías por viaje en un solo lugar.",
        quePuedesHacer: [
          "Ver estadías activas o filtrar por estado, tipo y período.",
          "Seguir el avance de la estadía, el alta prevista y los cuidados especiales.",
          "Buscar por paciente y cambiar el estado de la internación.",
        ],
        porQueTeConviene: [
          "Sabés quién está internado y qué paciente requiere atención especial ahora.",
          "Se ordena la ocupación y queda el historial de cada estadía.",
        ],
      },
      {
        nombre: "Grooming",
        icono: Scissors,
        descripcion:
          "Sesiones de peluquería, servicios y seguimiento visual.",
        quePuedesHacer: [
          "Registrar sesiones con inicio, fin, duración y precio.",
          "Asignar peluquero, servicio y observaciones a cada sesión.",
          "Filtrar por estado, profesional y período, y ver el detalle de cada turno.",
        ],
        porQueTeConviene: [
          "La peluquería trabaja organizada y sin cruzar horarios.",
          "Cada servicio queda registrado con su precio y detalle.",
        ],
      },
    ],
  },
  {
    id: "comercial",
    etiqueta: "Comercial",
    icono: Store,
    modulos: [
      {
        nombre: "Ventas",
        icono: Receipt,
        descripcion:
          "Facturas de venta, cobros y seguimiento de stock.",
        quePuedesHacer: [
          "Emitir facturas, facturas de crédito fiscal y tickets con ítems, servicios y promociones.",
          "Cobrar en distintos medios de pago, de contado o a crédito, con control de saldos.",
          "Anular ventas revirtiendo el stock y gestionar comprobantes pendientes.",
        ],
        porQueTeConviene: [
          "Cobrás y facturás en un mismo flujo, sin planillas paralelas.",
          "El stock y la caja se mantienen al día con cada venta.",
        ],
      },
      {
        nombre: "Servicios",
        icono: Activity,
        descripcion: "Catálogo de servicios, precios y duraciones.",
        quePuedesHacer: [
          "Dar de alta y editar los servicios que ofrece tu veterinaria.",
          "Definir precios y duración estimada de cada servicio.",
          "Tener el catálogo listo para usar en ventas y presupuestos.",
        ],
        porQueTeConviene: [
          "Un catálogo único evita precios desactualizados entre mostrador y profesionales.",
          "Acelera la carga de ventas y presupuestos.",
        ],
      },
      {
        nombre: "Promociones",
        icono: Sparkles,
        descripcion:
          "Combos con SKU propio que se venden como un solo ítem.",
        quePuedesHacer: [
          "Armar promociones combinando productos y servicios.",
          "Asignar un SKU propio y un precio promocional.",
          "Vender el combo como un único ítem en el comprobante.",
        ],
        porQueTeConviene: [
          "Creás ofertas claras sin desarmar el inventario.",
          "El mostrador vende combos en un clic.",
        ],
      },
    ],
  },
  {
    id: "inventario",
    etiqueta: "Inventario",
    icono: Boxes,
    modulos: [
      {
        nombre: "Productos",
        icono: Boxes,
        descripcion:
          "Medicamentos, alimentos, accesorios e insumos de la veterinaria.",
        quePuedesHacer: [
          "Gestionar productos con categoría, proveedor, precio, foto y control de lote.",
          "Controlar stock por lote y vencimiento, con ajustes y movimientos.",
          "Buscar, filtrar por categoría o proveedor y ordenar el listado.",
        ],
        porQueTeConviene: [
          "Conocés las existencias reales y evitás quiebres o vencimientos.",
          "Tenés trazabilidad de cada producto desde la compra hasta la venta.",
        ],
      },
      {
        nombre: "Carga inicial",
        icono: PackagePlus,
        descripcion:
          "Registrá el stock que ya tenés en la estantería para arrancar con el inventario al día.",
        quePuedesHacer: [
          "Cargar los productos existentes con su cantidad inicial.",
          "Indicar lote y vencimiento cuando el producto lo requiere.",
          "Confirmar la carga inicial en un solo paso.",
        ],
        porQueTeConviene: [
          "Pasás tu inventario actual a VetSirio sin empezar de cero.",
          "Las ventas y las alertas de vencimiento funcionan bien desde el primer día.",
        ],
      },
      {
        nombre: "Proveedores",
        icono: Truck,
        descripcion:
          "Laboratorios y distribuidores que abastecen tu inventario.",
        quePuedesHacer: [
          "Registrar y editar proveedores con sus datos de contacto y fiscales.",
          "Asociar proveedores a productos y compras.",
          "Buscar proveedores y controlar cuáles están activos.",
        ],
        porQueTeConviene: [
          "Agilizás compras y reposición sabiendo a quién pedirle cada producto.",
          "Centralizás los datos que necesitás para comprobantes y costos.",
        ],
      },
      {
        nombre: "Compras",
        icono: FileSpreadsheet,
        descripcion:
          "Facturas de proveedores, ingreso de stock y costo actualizado.",
        quePuedesHacer: [
          "Registrar facturas de compra con ítems, totales y observaciones.",
          "Ingresar stock automáticamente y actualizar el costo de los productos.",
          "Gestionar compras pendientes, activarlas, anularlas o eliminarlas.",
        ],
        porQueTeConviene: [
          "El inventario y los costos se actualizan solos al reponer mercadería.",
          "Tenés respaldo de cada compra y su impacto en el stock.",
        ],
      },
    ],
  },
  {
    id: "finanzas",
    etiqueta: "Finanzas",
    icono: Banknote,
    modulos: [
      {
        nombre: "Caja",
        icono: Banknote,
        descripcion: "Apertura, movimientos del día y cierre con arqueo.",
        quePuedesHacer: [
          "Abrir caja con monto inicial y controlar que haya una sola sesión abierta.",
          "Seguir los movimientos de efectivo y otros medios con el saldo esperado en vivo.",
          "Cerrar caja con arqueo opcional por denominación y consultar el historial.",
        ],
        porQueTeConviene: [
          "Sabés cuánto efectivo debería haber en el cajón en todo momento.",
          "El descuadre se detecta al cerrar y queda respaldado con observaciones.",
        ],
      },
      {
        nombre: "Egresos",
        icono: CreditCard,
        descripcion:
          "Gastos registrados fuera de compras, con su movimiento de caja.",
        quePuedesHacer: [
          "Registrar egresos con tipo, método de pago, comprobante y proveedor.",
          "Filtrar por estado, tipo, método y fechas.",
          "Anular un egreso con motivo, sin borrar el registro original.",
        ],
        porQueTeConviene: [
          "Todo gasto queda asociado a la caja abierta y ordenado en un solo lugar.",
          "La anulación deja rastro para auditoría y control.",
        ],
      },
      {
        nombre: "Facturación",
        icono: BadgeDollarSign,
        descripcion:
          "Libro de comprobantes emitidos y datos del timbrado fiscal.",
        quePuedesHacer: [
          "Ver el resumen del período por tipo de documento, estado, estado SIFEN y moneda.",
          "Consultar comprobantes con filtros y ver el detalle de ítems y pagos.",
          "Configurar timbrado, establecimiento y punto de expedición ante la DNIT.",
        ],
        porQueTeConviene: [
          "Tenés el control fiscal ordenado y listo para consultar.",
          "Sabés si estás habilitado para emitir comprobantes antes de vender.",
        ],
      },
    ],
  },
  {
    id: "gestion",
    etiqueta: "Gestión",
    icono: UserCog,
    modulos: [
      {
        nombre: "Reportes",
        icono: ChartColumn,
        descripcion:
          "Ventas, clientes, inventario, finanzas y atención en un solo lugar.",
        quePuedesHacer: [
          "Explorar resumen, ventas, clientes, inventario, conteo físico, finanzas y atención.",
          "Elegir el período de análisis para comparar resultados.",
          "Exportar reportes en PDF y Excel cuando tu rol tiene el permiso.",
        ],
        porQueTeConviene: [
          "Tomás decisiones con números reales de tu veterinaria.",
          "Detectás tendencias de ventas, stock y atención sin armar planillas.",
        ],
      },
      {
        nombre: "Personal",
        icono: UserCog,
        descripcion:
          "Usuarios, roles y permisos del equipo de la veterinaria.",
        quePuedesHacer: [
          "Dar de alta, editar, dar de baja lógica y reactivar integrantes.",
          "Asignar roles y controlar el acceso de cada persona por permisos.",
          "Consultar los roles y permisos disponibles en la plataforma.",
        ],
        porQueTeConviene: [
          "Cada persona accede solo a lo que necesita.",
          "Mantenés tu equipo ordenado y con sus accesos al día.",
        ],
      },
      {
        nombre: "Configuración",
        icono: Settings,
        descripcion: "Datos del negocio, marca, contacto y facturación.",
        quePuedesHacer: [
          "Cargar los datos legales del negocio con los que se emiten tus comprobantes.",
          "Personalizar el logo y el color de marca del sistema.",
          "Configurar contacto, timbrado DNIT y formato de impresión del comprobante.",
        ],
        porQueTeConviene: [
          "Tus comprobantes y la experiencia del equipo llevan tu identidad.",
          "Actualizás datos fiscales y de contacto sin depender de soporte.",
        ],
      },
      {
        nombre: "Sugerencias",
        icono: MessageSquarePlus,
        descripcion:
          "Contanos qué mejorarías de VetSirio. Tu mensaje lo lee directamente el equipo de la plataforma.",
        quePuedesHacer: [
          "Enviar sugerencias, ideas o reportes con el tipo de mensaje adecuado.",
          "Seguir el estado de cada mensaje enviado.",
          "Consultar el historial de tus sugerencias y las respuestas del equipo.",
        ],
        porQueTeConviene: [
          "Tu opinión influye en la evolución del producto.",
          "Tenés un canal directo con el equipo de VetSirio.",
        ],
      },
    ],
  },
];
