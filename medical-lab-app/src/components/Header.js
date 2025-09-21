import React from 'react';
import {
    AppBar,
    Toolbar,
    Typography,
    Button,
    Box,
    Avatar,
    Menu,
    MenuItem,
    IconButton
} from '@mui/material';
import {
    Logout as LogoutIcon,
    Person as PersonIcon,
    MedicalServices as MedicalIcon,
    AccountCircle as AccountIcon
} from '@mui/icons-material';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

const Header = ({ user, userRole }) => {
    const [anchorEl, setAnchorEl] = React.useState(null);

    const handleProfileMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error('Error signing out:', error);
        }
        handleMenuClose();
    };

    const getRoleDisplayName = (role) => {
        switch (role) {
            case 'patient': return 'مريض';
            case 'doctor': return 'دكتور';
            case 'technician': return 'فني';
            default: return 'مستخدم';
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'patient': return '#1976d2';
            case 'doctor': return '#dc004e';
            case 'technician': return '#2e7d32';
            default: return '#666';
        }
    };

    return (
        <AppBar position="fixed" sx={{ zIndex: 1100 }}>
            <Toolbar>
                <MedicalIcon sx={{ mr: 2 }} />
                <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                    معمل الصياد - نظام إدارة التحاليل
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar
                            sx={{
                                bgcolor: getRoleColor(userRole),
                                width: 32,
                                height: 32
                            }}
                        >
                            <PersonIcon sx={{ fontSize: 18 }} />
                        </Avatar>
                        <Typography variant="body2">
                            {getRoleDisplayName(userRole)}
                        </Typography>
                    </Box>

                    <IconButton
                        size="large"
                        edge="end"
                        aria-label="account of current user"
                        aria-controls="primary-search-account-menu"
                        aria-haspopup="true"
                        onClick={handleProfileMenuOpen}
                        color="inherit"
                    >
                        <AccountIcon />
                    </IconButton>
                </Box>

                <Menu
                    id="primary-search-account-menu"
                    anchorEl={anchorEl}
                    anchorOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    keepMounted
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                >
                    <MenuItem onClick={handleLogout}>
                        <LogoutIcon sx={{ mr: 2 }} />
                        تسجيل الخروج
                    </MenuItem>
                </Menu>
            </Toolbar>
        </AppBar>
    );
};

export default Header;
