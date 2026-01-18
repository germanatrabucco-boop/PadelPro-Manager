"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icons } from "@/components/icons";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import bgLogin from "../../../assets/login/bg_login.png";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("ejemplo@club.com");
  const [password, setPassword] = useState("password");
  
  const auth = getAuth();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard");
    } catch (error) {
      console.error("Authentication error", error);
      toast({
        variant: "destructive",
        title: "Authentication Failed",
        description: "Please check your email and password and try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2">
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-gray-900 text-white">
        <Image
          src={bgLogin}
          alt="Padel court background"
          fill
          className="object-cover opacity-30"
          placeholder="blur"
        />
        <div className="relative z-10 flex items-center gap-2">
          <Icons.logo className="h-8 w-8 text-primary" />
          <span className="text-lg font-semibold">PADELPRO MANAGER</span>
        </div>
        <div className="relative z-10 mt-auto">
          <h1 className="text-5xl font-bold">
            Gestión profesional
            <br />
            <span className="text-primary">para tu club</span>
          </h1>
          <p className="mt-4 text-lg text-gray-300">
            Optimiza tus canchas, gestiona torneos y fideliza a tus jugadores
            con la herramienta más avanzada del mercado.
          </p>
        </div>
        <div className="relative z-10 mt-12 flex items-center gap-2">
            <span className="h-1.5 w-10 rounded-full bg-primary"></span>
            <span className="h-1.5 w-4 rounded-full bg-gray-600"></span>
            <span className="h-1.5 w-4 rounded-full bg-gray-600"></span>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 py-12 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8 lg:hidden">
             <div className="mb-4 flex justify-center">
                <Icons.logo className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">PadelPro Manager</h1>
          </div>
          <div className="mb-6 text-left">
            <h2 className="text-3xl font-bold">Iniciar Sesión</h2>
            <p className="text-muted-foreground">
              Ingresa tus credenciales para acceder al panel.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Usuario o Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="ejemplo@club.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12"
              />
            </div>
            <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                    <Label htmlFor="password">Contraseña</Label>
                    <Link href="#" className="text-sm text-primary hover:underline">
                        ¿La olvidaste?
                    </Link>
                </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="h-5 w-5"/> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
             <div className="flex items-center space-x-2">
              <Checkbox id="remember" />
              <Label htmlFor="remember" className="font-normal text-muted-foreground">Recordar mi sesión</Label>
            </div>
            <Button type="submit" className="w-full h-12 text-base" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? "Iniciando..." : "Entrar al sistema"}
            </Button>
          </form>
           <div className="my-6 flex items-center">
                <div className="flex-grow border-t border-border"></div>
                <span className="mx-4 text-sm text-muted-foreground">¿No tienes una cuenta todavía?</span>
                <div className="flex-grow border-t border-border"></div>
            </div>
            <Button variant="outline" className="w-full h-12 text-base">
                Solicitar Registro para Club
            </Button>
        </div>
      </div>
    </div>
  );
}
