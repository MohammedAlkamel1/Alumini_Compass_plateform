export default function Footer({ appName = 'App', version = '1.0.0' }) {
  const year = new Date().getFullYear();

  return (
    <footer className="py-4 px-6 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <p className="text-center text-sm text-gray-500 dark:text-gray-400">
        &copy; {year} {appName}. All rights reserved. v{version}
      </p>
    </footer>
  );
}
