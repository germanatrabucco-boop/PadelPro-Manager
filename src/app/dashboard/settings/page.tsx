
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Building,
  Grid3x3,
  ImageIcon,
  Pencil,
  Trash2,
  Plus,
  MapPin,
  Gem,
  Lightbulb,
  BrickWall,
  LightbulbOff,
} from "lucide-react";

const courts = [
  {
    name: "Pista 1 Central",
    location: "Ubicación Norte",
    features: [
      {
        name: "Cristal",
        icon: <Gem className="h-3 w-3" />,
      },
      {
        name: "Iluminada",
        icon: <Lightbulb className="h-3 w-3" />,
      },
    ],
  },
  {
    name: "Pista 2 Muro",
    location: "Ubicación Exterior",
    features: [
      {
        name: "Muro",
        icon: <BrickWall className="h-3 w-3" />,
      },
      {
        name: "Sin Luz",
        icon: <LightbulbOff className="h-3 w-3" />,
      },
    ],
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">
            PASO 1 DE 2: CONFIGURACIÓN INICIAL
          </p>
          <Progress value={50} className="h-2" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Configuración del Club
            </h1>
            <p className="text-muted-foreground">
              Personaliza la identidad de tu club y define las pistas
              disponibles para tus jugadores.
            </p>
          </div>
          <Button size="lg">
            Siguiente Paso <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Club Profile Card */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Building className="h-5 w-5 text-primary" />
                <span>Perfil del Club</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>LOGO DEL CLUB</Label>
                <div className="flex items-center gap-4">
                  <div className="flex h-24 w-24 items-center justify-center rounded-lg border-2 border-dashed bg-muted/50">
                    <ImageIcon className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div>
                    <Button variant="link" className="p-0 text-primary">
                      Subir nueva imagen
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      JPG, PNG o SVG. Máx 2MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="club-name">NOMBRE DEL CLUB</Label>
                <Input
                  id="club-name"
                  placeholder="Ej: Padel King Center"
                  defaultValue="Padel King Center"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">DIRECCIÓN</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="address"
                    placeholder="Calle, Número, Ciudad..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">TELÉFONO DE CONTACTO</Label>
                <Input
                  id="phone"
                  placeholder="+34 600 000 000"
                  defaultValue="+34 600 000 000"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Court Management Section */}
        <div className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Grid3x3 className="h-5 w-5 text-primary" />
              <span>Gestión de Canchas</span>
            </h2>
            <Badge variant="secondary">{courts.length} Pistas registradas</Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {courts.map((court, index) => (
              <Card
                key={index}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardHeader className="flex-row items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Grid3x3 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <h3 className="font-bold">{court.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {court.location}
                  </p>
                </CardContent>
                <CardFooter className="gap-2">
                  {court.features.map((feature, i) => (
                    <Badge key={i} variant="outline" className="flex items-center gap-1.5 font-normal">
                      {feature.icon}
                      {feature.name}
                    </Badge>
                  ))}
                </CardFooter>
              </Card>
            ))}

            <button className="flex min-h-[210px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-card text-muted-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Plus className="h-5 w-5" />
              </div>
              <span className="font-semibold">Añadir Cancha</span>
              <span className="text-sm">Configura una nueva pista</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
