import {
  Globe,
  AppWindow,
  Smartphone,
  Cpu,
  Palette,
  Bot,
  Workflow,
  Cloud,
  Share2,
  Video,
  Film,
  TrendingUp,
  ShoppingBag,
  ShieldCheck,
  Layers,
  Monitor,
  Terminal,
  BrainCircuit,
  BarChart3,
  Shield,
  GitBranch,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Globe,
  AppWindow,
  Smartphone,
  Cpu,
  Palette,
  Bot,
  Workflow,
  Cloud,
  Share2,
  Video,
  Film,
  TrendingUp,
  ShoppingBag,
  ShieldCheck,
  Layers,
  Monitor,
  Terminal,
  BrainCircuit,
  BarChart3,
  Shield,
  GitBranch,
};

export function DynamicIcon({
  name,
  className,
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = ICON_MAP[name] ?? Layers;
  return <Icon className={className} style={style} aria-hidden="true" />;
}
