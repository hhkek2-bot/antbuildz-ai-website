import { notFound } from 'next/navigation';
import '../console-design-system.css';
import Review from './review';

export const metadata = {
  title: 'AI Agent Console | Local design review',
  robots: { index: false, follow: false },
};

export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Review />;
}
