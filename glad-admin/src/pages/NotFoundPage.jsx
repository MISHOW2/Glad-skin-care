import EmptyState from '../components/ui/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon="alert"
      title="Page not found"
      text="That page doesn’t exist."
      actionLabel="Back to dashboard"
      actionTo="/"
    />
  );
}
