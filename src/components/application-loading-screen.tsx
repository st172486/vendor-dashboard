import { LoadingSpinner } from './LoadingSpinner';

export default function ApplicationLoadingScreen() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <LoadingSpinner />
        <p className="mt-4 text-lg text-gray-600">Loading application...</p>
      </div>
    </div>
  );
}
