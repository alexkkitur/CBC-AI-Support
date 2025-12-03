const API_BASE_URL = 'http://localhost:5000';

export const useSecurityAPI = () => {
  // Two-Factor Authentication
  const setup2FA = async () => {
    const response = await fetch(`${API_BASE_URL}/api/security/2fa/setup`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Setup failed');
    return await response.json();
  };

  const enable2FA = async (code: string) => {
    const response = await fetch(`${API_BASE_URL}/api/security/2fa/enable`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) throw new Error('Enable failed');
    return await response.json();
  };

  const disable2FA = async (code: string) => {
    const response = await fetch(`${API_BASE_URL}/api/security/2fa/disable`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) throw new Error('Disable failed');
    return await response.json();
  };

  // Data Export
  const exportData = async (dataTypes: string[], format: string) => {
    try {
      const API_BASE_URL = 'http://localhost:5000';
      const response = await fetch(`${API_BASE_URL}/api/security/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ dataTypes, format }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Export failed');
      }

      // Handle file download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_data_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export error:', error);
      throw error;
    }
  };

  // Privacy Settings
  const getPrivacySettings = async () => {
    const response = await fetch(`${API_BASE_URL}/api/security/privacy`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Failed to get privacy settings');
    return await response.json();
  };

  const updatePrivacySettings = async (settings: any) => {
    const response = await fetch(`${API_BASE_URL}/api/security/privacy`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({ settings }),
    });
    if (!response.ok) throw new Error('Failed to update privacy settings');
    return await response.json();
  };

  const deleteAccount = async () => {
    const response = await fetch(`${API_BASE_URL}/api/security/delete-account`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Failed to delete account');
    return await response.json();
  };

  // Session Management
  const getSessions = async () => {
    const response = await fetch(`${API_BASE_URL}/api/security/sessions`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Failed to get sessions');
    return await response.json();
  };

  const terminateSession = async (sessionId: string) => {
    const response = await fetch(`${API_BASE_URL}/api/security/sessions/${sessionId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Failed to terminate session');
    return await response.json();
  };

  const terminateAllSessions = async () => {
    const response = await fetch(`${API_BASE_URL}/api/security/sessions/terminate-all`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });
    if (!response.ok) throw new Error('Failed to terminate sessions');
    return await response.json();
  };

  return {
    // 2FA
    setup2FA,
    enable2FA,
    disable2FA,
    // Data Export
    exportData,
    // Privacy
    getPrivacySettings,
    updatePrivacySettings,
    deleteAccount,
    // Sessions
    getSessions,
    terminateSession,
    terminateAllSessions,
  };
};