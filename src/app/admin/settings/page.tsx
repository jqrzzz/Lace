import SettingsForm from "./SettingsForm";

export default function SettingsPage() {
  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="font-heading text-3xl text-charcoal mb-1">Settings</h1>
        <p className="text-sm text-warm-gray">
          Manage your profile and owner preferences. Vela always submits proposed changes for review.
        </p>
      </div>
      <SettingsForm />
    </div>
  );
}
