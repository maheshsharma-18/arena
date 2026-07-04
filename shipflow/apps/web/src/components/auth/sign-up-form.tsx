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
import {signUp, signIn} from '@shipflow/auth/client';

/**
 * BetterAuth email/password sign-up (PRD §5.2). On success, BetterAuth
 * creates the session and we redirect straight into `/workspace` — the
 * server-side layout guard there decides onboarding vs. straight-to-app.
 */
export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const {error: signUpError} = await signUp.email({name, email, password});
    setIsSubmitting(false);
    if (signUpError) {
      setError(signUpError.message ?? 'Could not create your account. Please try again.');
      return;
    }
    router.push('/workspace');
  }

  return (
    <Card variant="default" style={{padding: 32, width: 400}}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Heading level={1}>Create your account</Heading>
          <Text type="body" color="secondary">
            Start turning feature requests into shipped, reviewed code.
          </Text>
        </VStack>

        {error && <Banner status="error" title={error} />}

        <form onSubmit={handleSubmit} style={{width: '100%'}}>
          <FormLayout>
            <TextInput label="Name" value={name} onChange={setName} isRequired />
            <TextInput label="Email" type="email" value={email} onChange={setEmail} isRequired />
            <TextInput
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              isRequired
              description="At least 8 characters."
            />
            <div style={{width: '100%'}}>
              <Button label="Sign up" variant="primary" type="submit" isLoading={isSubmitting} />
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
          Already have an account? <Link href="/sign-in">Sign in</Link>
        </Text>
      </VStack>
    </Card>
  );
}
