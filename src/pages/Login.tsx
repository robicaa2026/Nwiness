import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Lock, User, Mail, ShieldCheck } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [userCode, setUserCode] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!userCode || !password) {
      toast.error('נא למלא את כל השדות');
      return;
    }
    setLoading(true);
    try {
      const { data: users, error } = await supabase
        .from('system_users')
        .select('*')
        .eq('user_code', userCode)
        .eq('is_active', true)
        .limit(1);

      if (error) throw error;
      if (!users || users.length === 0) {
        toast.error('קוד משתמש לא נמצא');
        return;
      }

      const user = users[0];
      if (user.password !== password) {
        toast.error('סיסמא שגויה');
        return;
      }

      // Fixed verification code for development
      const code = '123456';
      
      // Store verification code
      const { error: codeError } = await supabase.from('verification_codes').insert({
        user_id: user.id,
        code,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      });

      if (codeError) throw codeError;

      setPendingUser(user);
      setStep('verify');
      toast.success('קוד אימות: 123456');
    } catch (err: any) {
      toast.error('שגיאה בהתחברות');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verificationCode) {
      toast.error('נא להזין את קוד האימות');
      return;
    }
    setLoading(true);
    try {
      const { data: codes, error } = await supabase
        .from('verification_codes')
        .select('*')
        .eq('user_id', pendingUser.id)
        .eq('code', verificationCode)
        .eq('used', false)
        .gte('expires_at', new Date().toISOString())
        .limit(1);

      if (error) throw error;
      if (!codes || codes.length === 0) {
        toast.error('קוד אימות שגוי או שפג תוקפו');
        return;
      }

      // Mark code as used
      await supabase.from('verification_codes').update({ used: true }).eq('id', codes[0].id);

      // Update last login
      await supabase.from('system_users').update({ last_login: new Date().toISOString() }).eq('id', pendingUser.id);

      login(pendingUser);
      toast.success(`ברוך הבא, ${pendingUser.username}!`);
      navigate('/dashboard');
    } catch (err: any) {
      toast.error('שגיאה באימות');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center gradient-primary p-4" dir="rtl">
      <Card className="w-full max-w-md shadow-2xl border-0">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-4">
            <ShieldCheck className="w-8 h-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">מערכת ניהול מכרזים</CardTitle>
          <p className="text-muted-foreground text-sm mt-1">
            {step === 'credentials' ? 'הזן את פרטי ההתחברות שלך' : 'הזן את קוד האימות שנשלח למייל'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {step === 'credentials' ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="userCode">קוד משתמש</Label>
                <div className="relative">
                  <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="userCode"
                    className="pr-10"
                    value={userCode}
                    onChange={(e) => setUserCode(e.target.value)}
                    placeholder="הזן קוד משתמש"
                    maxLength={8}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">סיסמא</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    className="pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="הזן סיסמא"
                    maxLength={12}
                    onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  />
                </div>
              </div>
              <Button className="w-full" onClick={handleLogin} disabled={loading}>
                {loading ? 'מתחבר...' : 'התחבר'}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="code">קוד אימות</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="code"
                    className="pr-10 text-center text-2xl tracking-widest"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                  />
                </div>
              </div>
              <Button className="w-full" onClick={handleVerify} disabled={loading}>
                {loading ? 'מאמת...' : 'אמת והתחבר'}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => { setStep('credentials'); setVerificationCode(''); }}>
                חזרה
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
