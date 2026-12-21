import { Button, PageHero } from '../components/ui'
import useDocumentTitle from '../lib/useDocumentTitle'

const COPY = {
  recording: {
    eyebrow: 'Event recording',
    lead: 'This recording is available to registered participants. Online access is coming soon to the new website — please contact us for access in the meantime.',
  },
  access: {
    eyebrow: 'Recording access',
    lead: 'Access to event recordings is being moved to the new website. Please contact us and we will share your recording.',
  },
  payment: { eyebrow: 'Coming soon', lead: 'Online payments are not available on the website yet. Please contact us to register or complete your payment.' },
  form: { eyebrow: 'Coming soon', lead: 'This form is not available on the website yet. Please contact us by phone, email or WhatsApp.' },
  account: { eyebrow: 'Coming soon', lead: 'Accounts and login are not available on the website yet.' },
}

/** Gated recordings and payment/registration/account flows that are not available yet. */
export default function RestrictedPage({ item }) {
  const copy = COPY[item.kind] ?? COPY.account
  useDocumentTitle(item.title)
  return (
    <PageHero
      eyebrow={copy.eyebrow}
      title={item.title}
      lead={copy.lead}
      actions={
        <>
          <Button to="/contact-us/">Contact us</Button>
          <Button to="/events-page/" variant="outline">
            Upcoming events
          </Button>
        </>
      }
    />
  )
}
