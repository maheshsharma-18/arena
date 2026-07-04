'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Card} from '@astryxdesign/core/Card';
import {FormLayout} from '@astryxdesign/core/FormLayout';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Banner} from '@astryxdesign/core/Banner';
import Link from 'next/link';
import {signIn} from '@shipflow/auth/client';

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const {error: signInError} = await signIn.email({email, password});
    setIsSubmitting(false);
    if (signInError) {
      setError(signInError.message ?? 'Invalid email or password.');
      return;
    }
    router.push('/workspace');
  }

  return (
    <Card variant="default" style={{padding: 32, width: 400}}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={1}>Welcome back</Heading>
          <Text type="body" color="secondary">
            Sign in to your ShipFlow workspace.
          </Text>
        </VStack>

        {error && <Banner status="error" title={error} />}

        <form onSubmit={handleSubmit} style={{width: '100%'}}>
          <FormLayout>
            <TextInput label="Email" type="email" value={email} onChange={setEmail} isRequired />
            <TextInput label="Password" type="password" value={password} onChange={setPassword} isRequired />
            <div style={{width: '100%'}}>
              <Button label="Sign in" variant="primary" type="submit" isLoading={isSubmitting} />
            </div>
          </FormLayout>
        </form>

        <Divider />

        <Button
          label="Continue with GitHub"
          variant="secondary"
          onClick={() => signIn.social({provider: 'github', callbackURL: '/workspace'})}
        />

        <Text type="supporting" color="secondary" style={{textAlign: 'center'}}>
          Don't have an account? <Link href="/sign-up">Sign up</Link>
        </Text>
      </VStack>
    </Card>
  );
}
