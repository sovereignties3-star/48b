import React, { useState, useCallback } from 'react';
import { Button, Card, Input, Typography, Spin, Alert } from 'antd';
import { UserOutlined, LockOutlined, CheckCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';

const { Title, Paragraph, Text } = Typography;

interface ZKPLoginProps {
  onLoginSuccess: (proof: string) => void;
  onLoginError: (error: string) => void;
}

const ZKPLogin: React.FC<ZKPLoginProps> = ({ onLoginSuccess, onLoginError }) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [proofGenerated, setProofGenerated] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Mock function to simulate ZKP generation
  // In a real application, this would involve a complex cryptographic library
  // and interaction with a ZKP circuit.
  const generateZeroKnowledgeProof = useCallback(async (user: string, pass: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      setIsLoading(true);
      setError(null);
      setTimeout(() => {
        if (user === 'verified_citizen' && pass === 'secure_password') {
          // Simulate a complex ZKP string
          const mockProof = `zkp_proof_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
          resolve(mockProof);
        } else {
          reject(new Error('Invalid credentials or proof generation failed.'));
        }
        setIsLoading(false);
      }, 2000); // Simulate network/computation delay
    });
  }, []);

  const handleLogin = useCallback(async () => {
    try {
      const proof = await generateZeroKnowledgeProof(username, password);
      setProofGenerated(true);
      onLoginSuccess(proof);
    } catch (err: any) {
      setError(err.message || 'Failed to generate ZKP.');
      onLoginError(err.message || 'Failed to generate ZKP.');
    }
  }, [username, password, generateZeroKnowledgeProof, onLoginSuccess, onLoginError]);

  return (
    <Card
      style={{ maxWidth: 400, margin: '50px auto', padding: '20px' }}
      hoverable
      title={
        <Title level={3} style={{ textAlign: 'center', marginBottom: 0 }}>
          <UserOutlined /> Privacy-First Login
        </Title>
      }
    >
      <Paragraph type="secondary" style={{ textAlign: 'center', marginBottom: '20px' }}>
        Verify your identity without revealing personal data using Zero-Knowledge Proofs.
      </Paragraph>

      <Input
        prefix={<UserOutlined />}
        placeholder="Username (e.g., verified_citizen)"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        size="large"
        style={{ marginBottom: '15px' }}
        disabled={isLoading || proofGenerated}
      />
      <Input.Password
        prefix={<LockOutlined />}
        placeholder="Password (e.g., secure_password)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        size="large"
        style={{ marginBottom: '25px' }}
        disabled={isLoading || proofGenerated}
      />

      {error && (
        <Alert
          message="Login Error"
          description={error}
          type="error"
          showIcon
          icon={<ExclamationCircleOutlined />}
          style={{ marginBottom: '20px' }}
        />
      )}

      {proofGenerated ? (
        <Alert
          message="Proof Generated Successfully!"
          description="Your identity has been verified without revealing your data."
          type="success"
          showIcon
          icon={<CheckCircleOutlined />}
          style={{ marginBottom: '20px' }}
        />
      ) : (
        <Button
          type="primary"
          onClick={handleLogin}
          loading={isLoading}
          block
          size="large"
          icon={isLoading ? <Spin /> : <LockOutlined />}
          disabled={!username || !password}
        >
          {isLoading ? 'Generating Proof...' : 'Generate ZKP & Login'}
        </Button>
      )}

      <Paragraph type="secondary" style={{ marginTop: '20px', fontSize: '0.85em', textAlign: 'center' }}>
        <Text strong>How it works:</Text> Your system generates a cryptographic proof that you possess valid credentials,
        without sending your actual username or password to the server. The server only verifies the proof.
      </Paragraph>
    </Card>
  );
};

export default ZKPLogin;