'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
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
  Loader2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import React, { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

// Type definitions
type CourtFeature = 'Cristal' | 'Iluminada' | 'Muro' | 'Sin Luz';
type Court = {
  name: string;
  location: string;
  features: CourtFeature[];
};
type ClubProfile = {
  name: string;
  address: string;
  phone: string;
  logoUrl?: string;
  courts: Court[];
};

const featureIcons: Record<CourtFeature, React.ReactNode> = {
  Cristal: <Gem className="h-3 w-3" />,
  Iluminada: <Lightbulb className="h-3 w-3" />,
  Muro: <BrickWall className="h-3 w-3" />,
  'Sin Luz': <LightbulbOff className="h-3 w-3" />,
};

const CLUB_ID = 'main-club-data'; // Using a fixed ID for the club document

export default function SettingsPage() {
  const [profile, setProfile] = useState<ClubProfile>({
    name: 'Padel King Center',
    address: '',
    phone: '+34 600 000 000',
    courts: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!firestore) return;
    const fetchClubProfile = async () => {
      setIsLoading(true);
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      const clubSnap = await getDoc(clubRef);

      if (clubSnap.exists()) {
        setProfile(clubSnap.data() as ClubProfile);
      } else {
        // If no profile exists, create one with default values
        await setDoc(clubRef, profile);
      }
      setIsLoading(false);
    };

    fetchClubProfile();
  }, [firestore]);
  
  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setProfile(prev => ({ ...prev, [id]: value }));
  };

  const handleSave = async () => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firestore is not available.' });
      return;
    }
    setIsSaving(true);
    try {
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      await setDoc(clubRef, profile, { merge: true });
      toast({ title: 'Éxito', description: 'La configuración del club se ha guardado.' });
      router.push('/dashboard/settings/schedule');
    } catch (error) {
      console.error('Error saving club profile:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar la configuración.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCourt = async (newCourt: Court) => {
    const updatedProfile = { ...profile, courts: [...profile.courts, newCourt] };
    setProfile(updatedProfile);
    setIsSaving(true);
     if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firestore is not available.' });
      return;
    }
    try {
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      await setDoc(clubRef, updatedProfile, { merge: true });
      toast({ title: 'Pista Añadida', description: `La pista ${newCourt.name} ha sido añadida.` });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo añadir la pista.' });
       // Revert optimistic update
      setProfile(profile);
    } finally {
      setIsSaving(false);
    }
  };
  
    const handleDeleteCourt = async (courtIndex: number) => {
    const courtToDelete = profile.courts[courtIndex];
    const updatedCourts = profile.courts.filter((_, index) => index !== courtIndex);
    const updatedProfile = { ...profile, courts: updatedCourts };
    
    setProfile(updatedProfile); // Optimistic update
    
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firestore is not available.' });
      return;
    }
    
    try {
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      await setDoc(clubRef, updatedProfile, { merge: true });
      toast({ title: 'Pista Eliminada', description: `La pista ${courtToDelete.name} ha sido eliminada.` });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo eliminar la pista.' });
      setProfile(profile); // Revert
    }
  };


  return (
    <div className="space-y-6">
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
          <Button size="lg" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Siguiente Paso'}
            {!isSaving && <ArrowRight className="ml-2 h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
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
                <Label htmlFor="name">NOMBRE DEL CLUB</Label>
                <Input
                  id="name"
                  placeholder="Ej: Padel King Center"
                  value={profile.name}
                  onChange={handleProfileChange}
                  disabled={isLoading}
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
                    value={profile.address}
                    onChange={handleProfileChange}
                    disabled={isLoading}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">TELÉFONO DE CONTACTO</Label>
                <Input
                  id="phone"
                  placeholder="+34 600 000 000"
                  value={profile.phone}
                  onChange={handleProfileChange}
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Grid3x3 className="h-5 w-5 text-primary" />
              <span>Gestión de Canchas</span>
            </h2>
            <Badge variant="secondary">{profile.courts.length} Pistas registradas</Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {isLoading ? (
              [...Array(2)].map((_, i) => <Card key={i} className="min-h-[210px]"><CardContent className="p-6 flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></CardContent></Card>)
            ) : (
                profile.courts.map((court, index) => (
                <Card
                  key={index}
                  className="flex flex-col justify-between transition-shadow hover:shadow-md"
                >
                  <CardHeader className="flex-row items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Grid3x3 className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" disabled>
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteCourt(index)}>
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
                  <CardFooter className="gap-2 flex-wrap">
                    {court.features.map((feature, i) => (
                      <Badge key={i} variant="outline" className="flex items-center gap-1.5 font-normal">
                        {featureIcons[feature]}
                        {feature}
                      </Badge>
                    ))}
                  </CardFooter>
                </Card>
              ))
            )}
            
            <AddCourtDialog onAddCourt={handleAddCourt} />
          </div>
        </div>
      </div>
    </div>
  );
}


function AddCourtDialog({ onAddCourt }: { onAddCourt: (court: Court) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [features, setFeatures] = useState<CourtFeature[]>([]);

  const handleFeatureChange = (feature: CourtFeature, checked: boolean) => {
    setFeatures(prev => checked ? [...prev, feature] : prev.filter(f => f !== feature));
  };

  const handleSubmit = () => {
    if (name) {
        onAddCourt({ name, location, features });
        // Reset form
        setName('');
        setLocation('');
        setFeatures([]);
        setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex min-h-[210px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-card text-muted-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Plus className="h-5 w-5" />
          </div>
          <span className="font-semibold">Añadir Cancha</span>
          <span className="text-sm">Configura una nueva pista</span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Añadir Nueva Cancha</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="court-name" className="text-right">Nombre</Label>
            <Input id="court-name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" placeholder="Ej: Pista 3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="court-location" className="text-right">Ubicación</Label>
            <Input id="court-location" value={location} onChange={(e) => setLocation(e.target.value)} className="col-span-3" placeholder="Ej: Exterior Sur" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="text-right">Características</Label>
            <div className="col-span-3 grid grid-cols-2 gap-4">
                {(Object.keys(featureIcons) as CourtFeature[]).map(feature => (
                     <div key={feature} className="flex items-center space-x-2">
                        <Checkbox id={feature} onCheckedChange={(checked) => handleFeatureChange(feature, !!checked)} />
                        <Label htmlFor={feature} className="font-normal flex items-center gap-2">
                            {featureIcons[feature]} {feature}
                        </Label>
                    </div>
                ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleSubmit}>Añadir Cancha</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
