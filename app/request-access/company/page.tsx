import { CompanyRegistrationWizard } from '@/features/company-access/components/company-registration-wizard';

export default function CompanyAccessPage() {
  return (
    <main className="min-h-screen bg-background py-10">
      <div className="container mx-auto px-4">
        <CompanyRegistrationWizard />
      </div>
    </main>
  );
}
