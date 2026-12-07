// Navegación: íconos por módulo y pantalla, iniciales y título según la ruta.
// Funciones puras (se prueban en navegacion.test.js).
import {
  ArrowLeftRight,
  Banknote,
  Boxes,
  Building2,
  Calculator,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  ChartLine,
  Circle,
  ClipboardList,
  CreditCard,
  FileClock,
  FileKey,
  FileSearch,
  FileText,
  FileX,
  FolderTree,
  HeartPulse,
  History,
  House,
  KeyRound,
  LayoutDashboard,
  Lock,
  Package,
  PackageMinus,
  Paperclip,
  Percent,
  Pill,
  Receipt,
  ReceiptText,
  ScrollText,
  Settings,
  Settings2,
  Shield,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Stethoscope,
  Store,
  Tags,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Truck,
  UserRound,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from "lucide-react";

export const ICONO_INICIO = House;

export const ICONOS_MODULO = {
  dsh: LayoutDashboard,
  pac: CalendarDays,
  cli: Stethoscope,
  fac: Receipt,
  inv: Package,
  egr: Wallet,
  rep: ChartColumn,
  mnt: Wrench,
  cfg: Settings,
  seg: Shield,
};

export const ICONOS_PANTALLA = {
  "DSH-01": LayoutDashboard,
  "PAC-01": Users,
  "PAC-02": CalendarDays,
  "CLI-01": ClipboardList,
  "CLI-02": Stethoscope,
  "CLI-03": Pill,
  "CLI-04": Paperclip,
  "CLI-05": History,
  "FAC-01": Receipt,
  "FAC-03": FileSearch,
  "FAC-04": FileX,
  "FAC-05": Banknote,
  "INV-01": Boxes,
  "INV-02": ShoppingCart,
  "INV-03": SlidersHorizontal,
  "INV-04": ScrollText,
  "INV-05": TriangleAlert,
  "EGR-01": Wallet,
  "EGR-02": PackageMinus,
  "REP-01": TrendingUp,
  "REP-02": TrendingDown,
  "REP-03": ChartLine,
  "REP-04": Calculator,
  "REP-05": ReceiptText,
  "REP-06": FileClock,
  "REP-07": Warehouse,
  "REP-08": ArrowLeftRight,
  "REP-09": PackageMinus,
  "REP-10": Trophy,
  "MNT-01": UserRound,
  "MNT-02": HeartPulse,
  "MNT-03": Package,
  "MNT-04": Tags,
  "MNT-05": Percent,
  "MNT-06": CreditCard,
  "MNT-07": FolderTree,
  "MNT-08": Truck,
  "CFG-01": Building2,
  "CFG-02": FileKey,
  "CFG-03": FileText,
  "CFG-04": Settings2,
  "CFG-05": CalendarCheck,
  "CFG-06": Store,
  "SEG-02": Users,
  "SEG-03": ShieldCheck,
  "SEG-04": KeyRound,
  "SEG-05": Lock,
  "SEG-06": ScrollText,
};

export const iconoModulo = (codigo) => ICONOS_MODULO[codigo] ?? Circle;
export const iconoPantalla = (codigo) => ICONOS_PANTALLA[codigo] ?? Circle;

const CONECTORES = new Set(["de", "del", "la", "las", "los", "el", "y", "e"]);

// "Clínica San José" → "CJ"; "Juan Carlos Pérez" → "JP"; "admin" → "A".
export function iniciales(texto) {
  const palabras = (texto ?? "")
    .trim()
    .split(/\s+/)
    .filter((p) => p && !CONECTORES.has(p.toLowerCase()));
  if (palabras.length === 0) return "?";
  const primera = palabras[0][0];
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1][0] : "";
  return (primera + ultima).toLocaleUpperCase("es");
}

// Rutas fuera del menú (sin permiso propio).
const RUTAS_FIJAS = {
  "/": { modulo: null, titulo: "Inicio" },
  "/seg/SEG-05": { modulo: "Seguridad", titulo: "Cambiar contraseña" },
};

// Título de la barra superior: la pantalla del menú cuya ruta coincide, con su módulo.
export function tituloDeRuta(menu, pathname) {
  const ruta = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (RUTAS_FIJAS[ruta]) return RUTAS_FIJAS[ruta];
  for (const m of menu ?? []) {
    const p = m.pantallas.find((x) => x.ruta === ruta);
    if (p) return { modulo: m.nombre, titulo: p.nombre };
  }
  return { modulo: null, titulo: "" };
}

// Módulo que contiene la ruta abierta (su grupo empieza desplegado).
export function moduloDeRuta(menu, pathname) {
  return (menu ?? []).find((m) => m.pantallas.some((p) => pathname.startsWith(p.ruta)))?.codigo ?? null;
}
