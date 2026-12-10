import { Component, Input } from "@angular/core";
import {
  LucideAngularModule,
  House,
  History,
  CloudRain,
  CloudSun,
  Wifi,
  WifiOff,
  TriangleAlert,
  ShieldCheck,
  LogOut,
  ArrowRight,
  ChevronRight,
  CalendarDays,
  Activity,
  Settings2,
  Eye,
  EyeOff,
  LoaderCircle,
  Warehouse,
  CircleHelp,
} from "lucide-angular";
@Component({
  selector: "app-icon",
  standalone: true,
  imports: [LucideAngularModule],
  template: `<lucide-icon
    [img]="icons[name] || icons['help']"
    [size]="size"
    [strokeWidth]="1.8"
    aria-hidden="true"
  />`,
})
export class IconComponent {
  @Input() name = "house";
  @Input() size = 24;
  readonly icons: Record<string, typeof House> = {
    house: House,
    history: History,
    rain: CloudRain,
    sun: CloudSun,
    wifi: Wifi,
    offline: WifiOff,
    alert: TriangleAlert,
    shield: ShieldCheck,
    logout: LogOut,
    arrow: ArrowRight,
    chevron: ChevronRight,
    calendar: CalendarDays,
    activity: Activity,
    settings: Settings2,
    eye: Eye,
    eyeoff: EyeOff,
    loader: LoaderCircle,
    roof: Warehouse,
    help: CircleHelp,
  };
}
