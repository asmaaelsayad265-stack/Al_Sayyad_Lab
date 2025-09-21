import React, { useState, useEffect } from 'react';
import {
    Container,
    Paper,
    Typography,
    Box,
    Card,
    CardContent,
    Grid,
    TextField,
    Button,
    List,
    ListItem,
    ListItemText,
    Divider,
    Chip,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton
} from '@mui/material';
import {
    Person as PersonIcon,
    Description as DescriptionIcon,
    Message as MessageIcon,
    Download as DownloadIcon,
    Send as SendIcon,
    Refresh as RefreshIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase';
import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    orderBy,
    serverTimestamp
} from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';

const PatientDashboard = () => {
    const { user } = useAuth();
    const [patientData, setPatientData] = useState(null);
    const [tests, setTests] = useState([]);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (user) {
            loadPatientData();
            loadTests();
            loadMessages();
        }
    }, [user]);

    const loadPatientData = async () => {
        try {
            const patientsRef = collection(db, 'patients');
            const q = query(patientsRef, where('email', '==', user.email));
            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                const patientDoc = querySnapshot.docs[0];
                setPatientData({ id: patientDoc.id, ...patientDoc.data() });
            }
        } catch (error) {
            console.error('Error loading patient data:', error);
            setError('حدث خطأ في تحميل البيانات الشخصية');
        }
    };

    const loadTests = async () => {
        try {
            const testsRef = collection(db, 'tests');
            const q = query(testsRef, where('patientEmail', '==', user.email));
            const querySnapshot = await getDocs(q);

            const testsData = [];
            querySnapshot.forEach((doc) => {
                testsData.push({ id: doc.id, ...doc.data() });
            });
            setTests(testsData);
        } catch (error) {
            console.error('Error loading tests:', error);
            setError('حدث خطأ في تحميل نتائج التحاليل');
        }
    };

    const loadMessages = async () => {
        try {
            const messagesRef = collection(db, 'messages');
            const q = query(
                messagesRef,
                where('patientEmail', '==', user.email),
                orderBy('timestamp', 'desc')
            );
            const querySnapshot = await getDocs(q);

            const messagesData = [];
            querySnapshot.forEach((doc) => {
                messagesData.push({ id: doc.id, ...doc.data() });
            });
            setMessages(messagesData);
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;

        try {
            await addDoc(collection(db, 'messages'), {
                patientEmail: user.email,
                patientName: patientData?.name || 'مريض',
                message: newMessage,
                type: 'patient_query',
                timestamp: serverTimestamp(),
                status: 'pending'
            });

            setNewMessage('');
            setSuccess('تم إرسال الاستفسار بنجاح');
            loadMessages();
        } catch (error) {
            console.error('Error sending message:', error);
            setError('حدث خطأ في إرسال الاستفسار');
        }
    };

    const downloadTestResult = async (test) => {
        if (!test.fileUrl) {
            setError('لا توجد ملف مرفق لهذا التحليل');
            return;
        }

        try {
            const fileRef = ref(storage, test.fileUrl);
            const downloadUrl = await getDownloadURL(fileRef);
            window.open(downloadUrl, '_blank');
        } catch (error) {
            console.error('Error downloading file:', error);
            setError('حدث خطأ في تحميل الملف');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'success';
            case 'pending': return 'warning';
            case 'in_progress': return 'info';
            default: return 'default';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'completed': return 'مكتمل';
            case 'pending': return 'في الانتظار';
            case 'in_progress': return 'قيد التنفيذ';
            default: return 'غير محدد';
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            {success && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
                    {success}
                </Alert>
            )}

            <Grid container spacing={3}>
                {/* Personal Information */}
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                                <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
                                <Typography variant="h6">
                                    البيانات الشخصية
                                </Typography>
                            </Box>
                            {patientData ? (
                                <Box>
                                    <Typography variant="body1" gutterBottom>
                                        <strong>الاسم:</strong> {patientData.name}
                                    </Typography>
                                    <Typography variant="body1" gutterBottom>
                                        <strong>البريد الإلكتروني:</strong> {patientData.email}
                                    </Typography>
                                    <Typography variant="body1" gutterBottom>
                                        <strong>رقم الهاتف:</strong> {patientData.phone || 'غير محدد'}
                                    </Typography>
                                    <Typography variant="body1">
                                        <strong>تاريخ الميلاد:</strong> {patientData.birthDate || 'غير محدد'}
                                    </Typography>
                                </Box>
                            ) : (
                                <Typography color="text.secondary">
                                    لا توجد بيانات شخصية
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Tests Results */}
                <Grid item xs={12} md={8}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                                <Box display="flex" alignItems="center">
                                    <DescriptionIcon sx={{ mr: 1, color: 'primary.main' }} />
                                    <Typography variant="h6">
                                        نتائج التحاليل
                                    </Typography>
                                </Box>
                                <Button
                                    startIcon={<RefreshIcon />}
                                    onClick={loadTests}
                                    size="small"
                                >
                                    تحديث
                                </Button>
                            </Box>

                            {tests.length > 0 ? (
                                <List>
                                    {tests.map((test, index) => (
                                        <React.Fragment key={test.id}>
                                            <ListItem>
                                                <ListItemText
                                                    primary={test.name}
                                                    secondary={
                                                        <Box>
                                                            <Typography variant="body2">
                                                                التاريخ: {test.date || 'غير محدد'}
                                                            </Typography>
                                                            <Typography variant="body2">
                                                                السبب: {test.reason || 'غير محدد'}
                                                            </Typography>
                                                            <Box mt={1}>
                                                                <Chip
                                                                    label={getStatusText(test.status)}
                                                                    color={getStatusColor(test.status)}
                                                                    size="small"
                                                                />
                                                            </Box>
                                                        </Box>
                                                    }
                                                />
                                                {test.fileUrl && (
                                                    <IconButton
                                                        onClick={() => downloadTestResult(test)}
                                                        color="primary"
                                                    >
                                                        <DownloadIcon />
                                                    </IconButton>
                                                )}
                                            </ListItem>
                                            {index < tests.length - 1 && <Divider />}
                                        </React.Fragment>
                                    ))}
                                </List>
                            ) : (
                                <Typography color="text.secondary" align="center">
                                    لا توجد نتائج تحاليل
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Messages */}
                <Grid item xs={12}>
                    <Card>
                        <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                                <MessageIcon sx={{ mr: 1, color: 'primary.main' }} />
                                <Typography variant="h6">
                                    الرسائل والاستفسارات
                                </Typography>
                            </Box>

                            <Box mb={3}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="اكتب استفسارك هنا..."
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    sx={{ mb: 2 }}
                                />
                                <Button
                                    variant="contained"
                                    startIcon={<SendIcon />}
                                    onClick={handleSendMessage}
                                    disabled={!newMessage.trim()}
                                >
                                    إرسال الاستفسار
                                </Button>
                            </Box>

                            {messages.length > 0 ? (
                                <List>
                                    {messages.map((message, index) => (
                                        <React.Fragment key={message.id}>
                                            <ListItem>
                                                <ListItemText
                                                    primary={message.message}
                                                    secondary={
                                                        <Box>
                                                            <Typography variant="body2">
                                                                {message.timestamp?.toDate?.()?.toLocaleString('ar-EG') || 'غير محدد'}
                                                            </Typography>
                                                            <Chip
                                                                label={message.status === 'pending' ? 'في الانتظار' : 'تم الرد'}
                                                                color={message.status === 'pending' ? 'warning' : 'success'}
                                                                size="small"
                                                            />
                                                        </Box>
                                                    }
                                                />
                                            </ListItem>
                                            {index < messages.length - 1 && <Divider />}
                                        </React.Fragment>
                                    ))}
                                </List>
                            ) : (
                                <Typography color="text.secondary" align="center">
                                    لا توجد رسائل
                                </Typography>
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Container>
    );
};

export default PatientDashboard;
