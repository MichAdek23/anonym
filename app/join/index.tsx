import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Notice } from '@/components/ui/Notice';
import { useInviteCode } from '@/hooks/useInviteCode';
import { ApiError, errorMessage } from '@/lib/api';
import { joinRoom } from '@/lib/rooms';

export default function JoinScreen() {
  const router = useRouter();
  const code = useInviteCode();
  const [problem, setProblem] = useState<{
    title: string;
    body: string;
    retry?: boolean;
  } | null>(null);

  const join = useCallback(async () => {
    setProblem(null);
    if (!code) {
      setProblem({
        title: 'This invite link is incomplete',
        body: 'Ask for the link again, or type the room code on the start page.',
      });
      return;
    }
    try {
      const room = await joinRoom(code);
      router.replace(`/chat/${room.id}`);
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.status === 404
          ? {
              title: 'This room is gone',
              body: 'It has self-destructed, or the invite link has a typo.',
            }
          : { title: 'Couldn’t join', body: errorMessage(error), retry: true },
      );
    }
  }, [code, router]);

  useEffect(() => {
    join();
  }, [join]);

  if (!problem) return <Notice loading body="Joining the room…" />;
  return (
    <Notice
      title={problem.title}
      body={problem.body}
      action={
        problem.retry
          ? { label: 'Try again', onPress: join }
          : { label: 'Go to start', onPress: () => router.replace('/open') }
      }
    />
  );
}
