import React, { useState } from 'react';
import {
    Container,
    Paper,
    TextField,
    Button,
    Typography,
    Box,
    Alert,
    Card,
    CardContent,
    Grid,
    Avatar
} from '@mui/material';
import {
    Person as PersonIcon,
    Email as EmailIcon,
    Lock as LockIcon,
    MedicalServices as MedicalIcon
} from '@mui/icons-material';
import { auth } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

const Login = () => {
    const [userType, setUserType] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [secretCode, setSecretCode] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleUserTypeSelect = (type) => {
        setUserType(type);
        setError('');
    };

    const handleLogin = async () => {
        if (!email || !password) {
            setError('يرجى إدخال البريد الإلكتروني وكلمة المرور');
            return;
        }

        if ((userType === 'doctor' || userType === 'technician') && !secretCode) {
            setError('يرجى إدخال كود الدخول');
            return;
        }

        if (userType === 'doctor' && secretCode !== 'DOC2024') {
            setError('كود الدكتور غير صحيح');
            return;
        }

        if (userType === 'technician' && secretCode !== 'TECH2024') {
            setError('كود الفني غير صحيح');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await signInWithEmailAndPassword(auth, email, password);
            // Success - user will be redirected by App component
        } catch (error) {
            console.error('Login error:', error);
            switch (error.code) {
                case 'auth/user-not-found':
                    setError('المستخدم غير موجود');
                    break;
                case 'auth/wrong-password':
                    setError('كلمة المرور غير صحيحة');
                    break;
                case 'auth/invalid-email':
                    setError('البريد الإلكتروني غير صحيح');
                    break;
                default:
                    setError('حدث خطأ في تسجيل الدخول');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container maxWidth="md" sx={{ mt: 4 }}>
            <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
                <Box textAlign="center" mb={4}>
                    <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 2, bgcolor: 'primary.main' }}>
                        <MedicalIcon sx={{ fontSize: 40 }} />
                    </Avatar>
                    <Typography variant="h4" component="h1" gutterBottom>
                        معمل الصياد
                    </Typography>
                    <Typography variant="h6" color="text.secondary">
                        نظام إدارة التحاليل الطبية
                    </Typography>
                </Box>

                {!userType ? (
                    <Grid container spacing={3}>
                        <Grid item xs={12} sm={4}>
                            <Card
                                onClick={() => handleUserTypeSelect('patient')}
                                sx={{
                                    cursor: 'pointer',
                                    transition: 'transform 0.2s',
                                    '&:hover': { transform: 'scale(1.05)' }
                                }}
                            >
                                <CardContent sx={{ textAlign: 'center', py: 4 }}>
                                    <PersonIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                                    <Typography variant="h6">مريض</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        دخول بدون كود
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <Card
                                onClick={() => handleUserTypeSelect('doctor')}
                                sx={{
                                    cursor: 'pointer',
                                    transition: 'transform 0.2s',
                                    '&:hover': { transform: 'scale(1.05)' }
                                }}
                            >
                                <CardContent sx={{ textAlign: 'center', py: 4 }}>
                                    <MedicalIcon sx={{ fontSize: 48, color: 'secondary.main', mb: 2 }} />
                                    <Typography variant="h6">دكتور</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        كود: DOC2024
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <Card
                                onClick={() => handleUserTypeSelect('technician')}
                                sx={{
                                    cursor: 'pointer',
                                    transition: 'transform 0.2s',
                                    '&:hover': { transform: 'scale(1.05)' }
                                }}
                            >
                                <CardContent sx={{ textAlign: 'center', py: 4 }}>
                                    <PersonIcon sx={{ fontSize: 48, color: 'success.main', mb: 2 }} />
                                    <Typography variant="h6">فني</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        كود: TECH2024
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                ) : (
                    <Box>
                        <Button
                            onClick={() => setUserType('')}
                            variant="outlined"
                            sx={{ mb: 3 }}
                        >
                            العودة لاختيار نوع المستخدم
                        </Button>

                        <Typography variant="h6" gutterBottom>
                            تسجيل دخول - {userType === 'patient' ? 'مريض' :
                                userType === 'doctor' ? 'دكتور' : 'فني'}
                        </Typography>

                        {(userType === 'doctor' || userType === 'technician') && (
                            <TextField
                                fullWidth
                                label="كود الدخول"
                                type="password"
                                value={secretCode}
                                onChange={(e) => setSecretCode(e.target.value)}
                                margin="normal"
                                required
                            />
                        )}

                        <TextField
                            fullWidth
                            label="البريد الإلكتروني"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            margin="normal"
                            required
                        />

                        <TextField
                            fullWidth
                            label="كلمة المرور"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            margin="normal"
                            required
                        />

                        {error && (
                            <Alert severity="error" sx={{ mt: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <Button
                            fullWidth
                            variant="contained"
                            size="large"
                            onClick={handleLogin}
                            disabled={loading}
                            sx={{ mt: 3, py: 1.5 }}
                        >
                            {loading ? 'جاري تسجيل الدخول...' : 'دخول'}
                        </Button>
                    </Box>
                )}
            </Paper>
        </Container>
    );
};

export default Login;
