import { useState, useEffect } from 'react';
import { timeAgo } from '@/utils/format';
import { AppText } from './AppText';

type PostedProps = {
  date: string;
};

export function Posted({ date }: PostedProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  return (
    <AppText variant="body" color="secondary">
      Posted {timeAgo(date, now)}
    </AppText>
  );
}