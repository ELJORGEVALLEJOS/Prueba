'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { loginMerchant, requestPasswordReset, resendVerificationEmail } from "@/lib/admin-api";
import { Lock, Mail } from 'lucide-react';
import { BrandMark } from '@/components/brand-mark';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [requestingReset, setRequestingReset] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setInfo('');
        setPreviewUrl('');

        try {
            await loginMerchant(email, password);
            router.push('/dashboard');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Credenciales inválidas';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const shouldShowResend = error.toLowerCase().includes('verificar tu correo');

    const handleResendVerification = async () => {
        if (!email.trim()) {
            setError('Ingresa tu email para reenviar la verificación.');
            return;
        }

        setResending(true);
        setInfo('');
        setPreviewUrl('');
        try {
            const response = (await resendVerificationEmail(
                email.trim().toLowerCase(),
            )) as { preview_url?: string };
            setInfo('Si el correo existe y esta pendiente, enviamos un nuevo enlace.');
            if (response?.preview_url) {
                setPreviewUrl(response.preview_url);
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'No se pudo reenviar el correo';
            setError(message);
        } finally {
            setResending(false);
        }
    };

    const handleRequestPasswordReset = async () => {
        if (!email.trim()) {
            setError('Ingresa tu email para enviarte el enlace de recuperación.');
            return;
        }

        setRequestingReset(true);
        setError('');
        setInfo('');
        setPreviewUrl('');
        try {
            const response = (await requestPasswordReset(
                email.trim().toLowerCase(),
            )) as { preview_url?: string };
            setInfo('Si el correo existe, enviamos un enlace para restablecer la contraseña.');
            if (response?.preview_url) {
                setPreviewUrl(response.preview_url);
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'No se pudo solicitar la recuperación';
            setError(message);
        } finally {
            setRequestingReset(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#FDFCFB] px-4 py-8 sm:px-6 lg:px-8 font-sans">
            <div className="w-full max-w-md space-y-8 rounded-[2rem] border border-gray-100 bg-white p-6 shadow-2xl shadow-gray-200/50 sm:space-y-10 sm:rounded-[2.5rem] sm:p-10">
                <div className="text-center">
                    <div className="mx-auto mb-6 w-fit">
                        <BrandMark size={80} className="h-20 w-20" priority />
                    </div>
                    <h2 className="text-3xl font-serif font-bold tracking-tight text-gray-900 leading-tight">
                        Bienvenido de nuevo
                    </h2>
                    <p className="mt-2 text-gray-500 text-sm">Administra tu catálogo con estilo</p>
                </div>

                <form className="space-y-6" onSubmit={handleLogin}>
                    <div className="space-y-4">
                        <div className="relative">
                            <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-gray-400 ml-1">Email de acceso</Label>
                            <div className="mt-1 relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-[#C5A059] text-gray-400">
                                    <Mail className="h-5 w-5" />
                                </div>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="acceso@tunegocio.com"
                                    className="pl-12 h-14 rounded-2xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-[#C5A059]/20 transition-all font-medium text-gray-900 placeholder:text-gray-300"
                                />
                            </div>
                        </div>

                        <div className="relative">
                            <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-gray-400 ml-1">Contraseña</Label>
                            <div className="mt-1 relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-[#C5A059] text-gray-400">
                                    <Lock className="h-5 w-5" />
                                </div>
                                <Input
                                    id="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="pl-12 h-14 rounded-2xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-[#C5A059]/20 transition-all font-medium text-gray-900 placeholder:text-gray-300"
                                />
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-medium border border-red-100 animate-shake">
                            {error}
                        </div>
                    )}

                    {info && (
                        <div className="bg-blue-50 text-blue-700 p-4 rounded-2xl text-sm font-medium border border-blue-100">
                            {info}
                            {previewUrl && (
                                <a
                                    href={previewUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 block break-all text-xs underline underline-offset-2"
                                >
                                    Abrir enlace de verificacion: {previewUrl}
                                </a>
                            )}
                        </div>
                    )}

                    <div className="grid gap-3">
                        {shouldShowResend && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleResendVerification}
                                disabled={resending}
                                className="w-full h-12 rounded-2xl border-gray-200 text-gray-800 hover:bg-gray-50"
                            >
                                {resending ? 'Reenviando enlace...' : 'Reenviar verificación'}
                            </Button>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleRequestPasswordReset}
                            disabled={requestingReset}
                            className="w-full h-12 rounded-2xl border-gray-200 text-gray-800 hover:bg-gray-50"
                        >
                            {requestingReset ? 'Enviando enlace...' : 'Olvidé mi contraseña'}
                        </Button>
                    </div>

                    <Button type="submit" className="w-full h-14 bg-[#C5A059] hover:bg-[#B48F4D] text-white text-lg font-bold rounded-2xl shadow-xl shadow-[#C5A059]/20 transition-all active:scale-[0.98] disabled:opacity-50" disabled={loading}>
                        {loading ? 'Iniciando sesión...' : 'Entrar al Panel'}
                    </Button>

                    <p className="text-center text-xs text-gray-400">
                        Daltri Menu
                    </p>
                </form>
            </div>
        </div>
    );
}
