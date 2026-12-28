alter table public.offers add column registration_url text not null default ''
  check (registration_url = '' or registration_url ~ '^https://[^[:space:]]+$');

alter policy "Public can read published offers" on public.offers
  using (is_published and exists (
    select 1 from public.offer_categories c where c.id = category_id and c.is_published
  ) and (service_group_id is null or exists (
    select 1 from public.offer_service_groups g
    where g.id = offers.service_group_id and g.category_id = offers.category_id and g.is_published
  )));

update public.offers set audience = 'Individual person'
where audience = 'Individual person or small group'
and category_id in (select id from public.offer_categories where category_type = 'service');

create function public.check_offer_format() returns trigger
language plpgsql set search_path = '' as $$
declare kind text;
begin
  select category_type into kind from public.offer_categories where id = new.category_id;
  if kind = 'service' then
    if not exists (select from public.offer_service_groups
      where id = new.service_group_id and category_id = new.category_id)
      or new.audience <> 'Individual person'
      or new.delivery_mode not in ('Online via Zoom', 'Online only',
        'Offline at the Devas Unlimited office', 'Online or offline at the Devas Unlimited office')
    then raise exception 'Choose a service group and individual session format'; end if;
  elsif new.service_group_id is not null or new.audience <> 'Community gathering'
    or new.delivery_mode <> (case when kind = 'retreat' then 'Offline only' else 'Online only' end)
  then raise exception 'Retreats are offline gatherings and events are online gatherings';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger check_offer_format before insert or update on public.offers
for each row execute function public.check_offer_format();

update public.offers set
  description = 'Your body is far more than a physical vessel — it holds profound intelligence and wisdom about what it needs to thrive.',
  details = $sections$[
    {"heading":"Your Body Holds Deep Wisdom","body":"Through our unique Speak to Your Body Deva service, you connect directly with the conscious spirit that guides your physical form. This allows you to receive insights about your health, habits, emotions, and lifestyle patterns that no external assessment can fully provide.\n\nYour body carries deep wisdom about what it needs to remain balanced, energized, and aligned with your highest wellbeing."},
    {"heading":"What Is Your Body Deva?","body":"Your Body Deva is the intelligent conscious energy that oversees and guides your physical body's functions, healing, and well-being.\n\nThis spiritual guardian understands how your lifestyle choices, emotions, thoughts, and daily habits affect your body and knows precisely what changes would serve your highest good.\n\nYour Body Deva has been with you throughout your incarnations and carries deep knowledge about your constitution and energetic blueprint."},
    {"heading":"Deep Insights Into Your Unique Health Blueprint","body":"During this profound 45-minute online session, our facilitator connects with your Body Deva to explore how different aspects of your life are influencing your overall wellness."},
    {"heading":"Dietary Impact Assessment","body":"","bullets":["Which foods nourish vs drain your body","Optimal eating patterns for your constitution","Hidden sensitivities or beneficial additions","Hydration and supplement guidance"]},
    {"heading":"Physical Activity Guidance","body":"","bullets":["Exercise that energizes your body","Movement practices that support healing","Rest and recovery needs","Postural or environmental adjustments"]},
    {"heading":"Emotional & Mental Health Connections","body":"","bullets":["How stress manifests in your body","Emotional blockages affecting your health","Mental habits influencing vitality","Energy practices to restore balance"]},
    {"heading":"Personalized Recommendations Just for You","body":"","bullets":["Habits you need to release immediately","Dietary changes that support healing","Physical practices to increase vitality","Emotional or mental shifts required","Lifestyle adjustments for well-being","Priority areas to focus on first"]},
    {"heading":"What to Expect in Your Session","body":"","bullets":["Sacred connection with your Body Deva","Understanding how lifestyle impacts your health","Direct communication answering your questions","Practical guidance you can apply immediately","Insights unique to your body's needs"]},
    {"heading":"Who Will Benefit Most","body":"","bullets":["Those feeling disconnected from their body's signals","Individuals seeking deeper health guidance","People ready to make conscious lifestyle changes","Anyone wanting to understand root causes of health issues","Those interested in intuitive wellness approaches"]},
    {"heading":"Sample Questions Your Body Deva Can Address","body":"","bullets":["What foods support my healing right now?","How is stress affecting my body?","What type of movement benefits me most?","What emotional patterns impact my health?","What change will improve my health the most?"]},
    {"heading":"Investment in Your Body's Wisdom","body":"Domestic – {domestic_price}\nInternational – {international_price}"},
    {"heading":"A note on care","body":"This service complements but does not replace professional medical care. Always consult healthcare providers for medical concerns."}
  ]$sections$::jsonb
where slug = 'speak-to-your-body-deva' and description like 'Your body carries deep wisdom. In this 45-minute session,%'
and jsonb_array_length(details) = 6;

insert into public.offers (category_id, slug, title, summary, description,
  delivery_mode, audience, location, sort_order)
select id, 'bhajan-gatherings', 'Bhajan Gatherings',
  'Join a group for devotional singing and quiet reflection.',
  'Gather in person for bhajans and meditation. Contact us for the next date and venue.',
  'Offline only', 'Community gathering', 'Various locations in India', 3
from public.offer_categories where slug = 'retreats'
on conflict (slug) do nothing;
