import { Link } from 'react-router-dom';

function Page({ title, children }) {
  return (
    <div className="wrap legal">
      <h1>{title}</h1>
      <p className="legal-date">Last updated: December 2026</p>
      {children}
    </div>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy Policy">
      <p>
        EventSphere Management helps organizers, exhibitors and attendees run expos. This page explains what
        information we keep, why we keep it and what control you have.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details: your name, email address, phone number (optional) and role.</li>
        <li>Your password, stored only as a one way hash. We cannot read it.</li>
        <li>Profile picture or company logo, and documents you upload for an exhibitor application.</li>
        <li>Exhibitor details: company name, products or services, description and contact information.</li>
        <li>Activity inside the service: expo registrations, bookmarked sessions, booth reservations, messages, support tickets and feedback.</li>
        <li>Booth visit counts, which organizers see as totals in their reports.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>
        To run your account, process registrations and booth requests, show exhibitor listings, send
        notifications and reminders about your sessions, and let organizers see how an expo is performing.
        We do not sell your information and we do not show advertising.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>Organizers (admins) can see applications, registrations and reports for the expos they run.</li>
        <li>Exhibitor company details and logos are shown publicly in the exhibitor directory once approved.</li>
        <li>Messages are visible to the sender and the exhibitor they are sent to, and to organizers who handle support.</li>
      </ul>

      <h2>Cookies and browser storage</h2>
      <p>
        We do not use tracking cookies. Your browser keeps your login token and your chosen theme so you do not have
        to sign in or pick a theme again. Logging out removes the login token.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can change your name, phone and picture at any time in <Link to="/account">My account</Link>.</li>
        <li>You can download a copy of your data from My account.</li>
        <li>You can delete your account and the data linked to it from My account. This cannot be undone.</li>
        <li>You agree to this policy when you create an account, and the date is recorded.</li>
      </ul>

      <h2>Keeping data safe</h2>
      <p>
        Passwords are hashed, sessions use signed tokens, access to each area is checked on the server by role, and the
        service limits repeated login attempts. No system is perfectly secure, so please use a strong password.
      </p>

      <h2>Questions</h2>
      <p>
        Send us a message through the Support page after you sign in, or use the feedback form on the home page.
      </p>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Terms and Conditions">
      <p>By creating an account or using EventSphere Management you agree to these terms.</p>

      <h2>Your account</h2>
      <p>
        Give accurate information and keep your password private. You are responsible for what happens under your
        account. Tell us if you think someone else has used it.
      </p>

      <h2>Using the service</h2>
      <ul>
        <li>Use EventSphere only for real expo activity: browsing, registering, applying and communicating.</li>
        <li>Do not upload anything unlawful, harmful or that you do not have the right to share.</li>
        <li>Do not try to break, overload or gain access to parts of the service that are not meant for you.</li>
        <li>Do not use the messaging features to send spam or abuse other users.</li>
      </ul>

      <h2>Exhibitors</h2>
      <p>
        Exhibitor applications are reviewed by the organizers. An approved application and an assigned booth can be
        changed or cancelled by the organizers if an expo changes or the rules are not followed. Company information
        you provide must be true and you must have the right to use your logo and documents.
      </p>

      <h2>Attendees</h2>
      <p>
        Registration and bookmarks help you plan your visit. Schedules can change, and we will notify you when they do.
      </p>

      <h2>Content you provide</h2>
      <p>
        You keep ownership of what you upload. You allow EventSphere to store and display it as needed to run the
        service, for example showing your logo in the exhibitor directory.
      </p>

      <h2>Availability</h2>
      <p>
        We work to keep the service running but do not promise it will always be available or free of errors. We may
        update or pause features for maintenance.
      </p>

      <h2>Ending your account</h2>
      <p>
        You can delete your account at any time in My account. The organizers may suspend accounts that break these
        terms.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. The date at the top shows the latest version. Continuing to use the service after a
        change means you accept it. See also our <Link to="/privacy">Privacy Policy</Link>.
      </p>
    </Page>
  );
}
