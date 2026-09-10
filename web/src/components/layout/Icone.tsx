import type { LucideIcon } from 'lucide-react';
import {
  Ban,
  Banknote,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  ChartColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  CircleHelp,
  CircleQuestionMark,
  ClipboardList,
  Clock,
  CloudUpload,
  Compass,
  CreditCard,
  Download,
  Feather,
  FileCheck,
  FileText,
  FileUp,
  Gift,
  GitBranch,
  GraduationCap,
  Hand,
  HeartPulse,
  Hourglass,
  IdCard,
  LayoutDashboard,
  LayoutGrid,
  Leaf,
  Lightbulb,
  Link,
  LogOut,
  Map,
  MapPin,
  MapPlus,
  Moon,
  Medal,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  Pencil,
  PhoneCall,
  Plus,
  Presentation,
  Receipt,
  Route,
  Save,
  Scale,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
  Target,
  Telescope,
  Trash2,
  TrendingUp,
  TriangleAlert,
  Truck,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  WalletCards,
  Waypoints,
  Workflow,
  X,
} from 'lucide-react';

/**
 * Ícone do Lucide pelo nome, como o `<i data-lucide="users">` do HTML antigo.
 *
 * No app Vanilla os ícones eram criados por um MutationObserver global que
 * varria o DOM a cada mudança procurando `[data-lucide]` e trocava por SVG.
 * Isso existia porque o HTML era montado com `innerHTML`. Em React o ícone é
 * um componente: nada precisa observar o documento, e some a janela em que o
 * ícone aparecia como espaço vazio antes de virar SVG.
 *
 * O registro abaixo é EXPLÍCITO de propósito. Importar o objeto `icons` do
 * pacote traz os 1818 ícones para dentro do bundle (+630 KB), porque um objeto
 * com todos eles não pode ser reduzido pelo tree-shaking. Listando só os 48
 * que o sistema usa, entra apenas o que aparece na tela.
 *
 * Os nomes são os mesmos `data-lucide` do HTML original. Cinco deles foram
 * renomeados no Lucide depois da versão 1.37 que o app embutia; as chaves
 * antigas continuam valendo aqui e apontam para o MESMO desenho, para quem
 * comparar o código novo com o antigo encontrar o nome que estava lá.
 */

const REGISTRO = {
  'alert-triangle': TriangleAlert,  // renomeado no Lucide desde a versão que o app Vanilla embutia
  'ban': Ban,
  'bar-chart-3': ChartColumn,  // renomeado no Lucide desde a versão que o app Vanilla embutia
  'banknote': Banknote,
  'bell': Bell,
  'briefcase': Briefcase,
  'building-2': Building2,
  'calendar-days': CalendarDays,
  'camera': Camera,
  'check': Check,
  'check-circle-2': CircleCheckBig,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'clipboard-list': ClipboardList,
  'clock': Clock,
  'compass': Compass,
  'credit-card': CreditCard,
  'download': Download,
  'file-check-2': FileCheck,  // renomeado no Lucide desde a versão que o app Vanilla embutia
  'feather': Feather,
  'file-text': FileText,
  'file-up': FileUp,
  'gift': Gift,
  'git-branch': GitBranch,
  'graduation-cap': GraduationCap,
  'help-circle': CircleQuestionMark,  // renomeado no Lucide desde a versão que o app Vanilla embutia
  'circle-help': CircleHelp,
  'hand': Hand,
  'heart-pulse': HeartPulse,
  'hourglass': Hourglass,
  'id-card': IdCard,
  'layout-dashboard': LayoutDashboard,
  'layout-grid': LayoutGrid,
  'leaf': Leaf,
  'lightbulb': Lightbulb,
  'link': Link,
  'log-out': LogOut,
  'map': Map,
  'map-pin': MapPin,
  'map-plus': MapPlus,
  'moon': Moon,
  'medal': Medal,
  'menu': Menu,
  'message-square': MessageSquare,
  'message-square-plus': MessageSquarePlus,
  'pencil': Pencil,
  'phone-call': PhoneCall,
  'plus': Plus,
  'presentation': Presentation,
  'receipt': Receipt,
  'route': Route,
  'save': Save,
  'scale': Scale,
  'search': Search,
  'settings': Settings,
  'share-2': Share2,
  'shield-check': ShieldCheck,
  'sparkles': Sparkles,
  'sun': Sun,
  'table-2': Table2,
  'target': Target,
  'telescope': Telescope,
  'trending-up': TrendingUp,
  'truck': Truck,
  'trash-2': Trash2,
  'upload-cloud': CloudUpload,  // renomeado no Lucide desde a versão que o app Vanilla embutia
  'user-cog': UserCog,
  'user-plus': UserPlus,
  'users': Users,
  'wallet': Wallet,
  'wallet-cards': WalletCards,
  'waypoints': Waypoints,
  'workflow': Workflow,
  'x': X,
} as const;

export type NomeIcone = keyof typeof REGISTRO;

export interface IconeProps {
  nome: string;
  tamanho?: number;
  className?: string;
}

export function Icone({ nome, tamanho = 18, className }: IconeProps) {
  const Componente: LucideIcon | undefined = REGISTRO[nome as NomeIcone];
  // Nome desconhecido não derruba a tela — no Vanilla o elemento simplesmente
  // ficava sem ícone.
  if (!Componente) return null;
  return <Componente size={tamanho} className={className} aria-hidden />;
}
