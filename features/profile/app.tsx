import CompanyMatchingApp from './company-matching-app';

export default function ProfileApp({ returnTo }: { returnTo?: string }) {
  return <CompanyMatchingApp returnTo={returnTo} />;
}
