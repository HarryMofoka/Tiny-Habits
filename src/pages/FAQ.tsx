import { Navigation } from "@/components/Navigation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ = () => (
  <div className="min-h-screen bg-background">
    <Navigation />
    <main className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-3xl font-bold mb-8">Frequently Asked Questions</h1>
      <Accordion type="single" collapsible>
        <AccordionItem value="1">
          <AccordionTrigger>How do adaptive goals work?</AccordionTrigger>
          <AccordionContent>
            Goals automatically shrink by 20% (by at least 1 unit, down to your minimum floor) after
            consecutive misses, and grow by 10% (by at least 1 unit, up to your maximum ceiling)
            after consecutive successes.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="2">
          <AccordionTrigger>Is my data stored locally or in the cloud?</AccordionTrigger>
          <AccordionContent>
            TinyHabits works offline-first using browser LocalStorage so you can start immediately
            without an account. When cloud sync is configured, you can optionally sign in to sync
            and back up your habits across devices—existing local habits migrate automatically on
            first sign-in.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="3">
          <AccordionTrigger>Can I backup and restore my data?</AccordionTrigger>
          <AccordionContent>
            Yes! Use the Export page to download your habits as a structured JSON file or import a
            validated backup at any time.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="4">
          <AccordionTrigger>What if I accidentally tap Done or Miss?</AccordionTrigger>
          <AccordionContent>
            Every habit card includes an Undo button for today&apos;s check-in, which resets
            today&apos;s status and restores the goal that was active before the log.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </main>
  </div>
);

export default FAQ;
