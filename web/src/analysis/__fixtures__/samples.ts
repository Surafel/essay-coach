import type { AgeBand } from "../../../../shared/types";

export const SAMPLES: Record<AgeBand, { weak: string; strong: string }> = {
  "8-10": {
    weak: `my dog is good. he is very nice. i like my dog alot. he is fun. we play a lot. my dog is good at fetch. my dog is big. i love him becuse he is nice and good`,
    strong: `My dog Biscuit is the best friend I have ever had. He is a fluffy golden puppy with floppy ears and a tail that never stops wagging.

Every morning, Biscuit wakes me up by licking my nose. Then we race to the kitchen for breakfast. He gobbles his food so quickly that he sometimes sneezes! After school, we play fetch in the park because he loves chasing tennis balls.

Biscuit is also brave. Once, a huge storm rattled our windows at night. I was scared, but Biscuit curled up beside me and kept me warm until the thunder stopped.

In the end, Biscuit makes every day brighter. Can you imagine life without a friend like that? I can't, and I hope we stay together forever.`,
  },
  "11-13": {
    weak: `School uniforms are bad. i think they are bad because they are bad. Kids dont like them. They are not nice. They cost alot of money. so we should not have them. There are many kids who hate them. Uniforms are bad and kids hate uniforms and parents hate uniforms and teachers maybe like uniforms but i dont know.`,
    strong: `Should students be forced to wear school uniforms? Although many schools require them, I believe uniforms do more harm than good for students and their families.

First, uniforms can be expensive. A single blazer may cost more than a week of groceries, and families with several children must buy many sets. For example, my cousin's parents spent hundreds of dollars before the school year even started. This money could be spent on books, sports or healthy food instead.

Second, uniforms limit self-expression. Clothing is one of the ways young people show their personality and creativity. When everyone dresses identically, students lose a simple, harmless way to express who they are. As a result, many students feel less comfortable and less confident at school.

Supporters argue that uniforms reduce bullying. However, students who want to tease others will simply find another reason, such as shoes, haircuts or backpacks. Therefore, uniforms do not solve the real problem, which is unkind behavior.

In conclusion, school uniforms cost families money and prevent students from expressing themselves, while offering few real benefits. Schools should focus on teaching respect rather than controlling what students wear.`,
  },
  "14-16": {
    weak: `Social media is a thing that alot of people use. It is very bad for teenagers. Teenagers use it alot. it is bad for them. There is a lot of bad stuff on social media. Social media makes people sad. Social media makes people addicted. Social media is used by everyone and everyone is on social media all the time and its really bad and they should stop using it because its bad.`,
    strong: `Few inventions have reshaped adolescence as dramatically as social media. While platforms like Instagram and TikTok offer genuine opportunities for connection and creativity, their design encourages compulsive use that can undermine teenagers' mental health, concentration and sleep.

The most significant concern is the effect on wellbeing. Research consistently links heavy social media use with higher rates of anxiety and depression among adolescents. Constant exposure to carefully edited images encourages unhealthy comparison, and many teenagers measure their self-worth through likes and followers. Consequently, an activity that appears social can leave young people feeling isolated.

Furthermore, these platforms are engineered to capture attention. Infinite scrolling, unpredictable notifications and autoplay features exploit the same psychological mechanisms as gambling. For instance, a student who intends to check one message may emerge an hour later with unfinished homework. Over time, this fragmented attention makes sustained, focused work increasingly difficult.

Sleep is another casualty. Teenagers frequently use their phones late at night, and the stimulating content delays the onset of sleep. Since adolescents already struggle to get enough rest, this habit damages memory, mood and academic performance.

Nevertheless, social media is not inherently harmful. It allows isolated teenagers to find supportive communities, and it gives young artists and activists a powerful platform. The problem lies not in the technology itself but in unrestricted, unreflective use.

In conclusion, social media demands thoughtful boundaries. Schools should teach digital literacy, families should establish phone-free evenings, and companies should be required to design products that respect, rather than exploit, the developing minds of their youngest users.`,
  },
  "17+": {
    weak: `Climate change is a big problem. It is very bad. The world is getting hotter. This is bad for animals and people. We need to do things about it. There are many things we can do. We can recycle. We can use less stuff. The goverment should do stuff too. Climate change is bad and we need to stop it now before it is to late.`,
    strong: `Climate change is frequently framed as a distant, abstract threat, yet its consequences are already reshaping economies, ecosystems and communities. Addressing it effectively requires not only technological innovation but also political courage and a fundamental reconsideration of how prosperity is measured.

The scientific consensus is unambiguous. Global average temperatures have risen by roughly 1.2°C since pre-industrial times, primarily because of greenhouse gas emissions from burning fossil fuels. Consequently, heatwaves have intensified, glaciers have retreated and sea levels continue to rise. These changes disproportionately affect vulnerable populations, particularly in low-income countries that contributed least to historical emissions.

Technological solutions are advancing rapidly. Renewable energy has become the cheapest source of new electricity in most markets, and battery storage costs have declined dramatically over the past decade. However, technology alone cannot guarantee a sufficiently rapid transition. Entrenched infrastructure, subsidies for fossil fuels and short electoral cycles all slow meaningful reform.

Therefore, policy must create the conditions for change. Carbon pricing, for example, incorporates environmental damage into market decisions, encouraging businesses to innovate. Similarly, public investment in transportation and efficient housing can reduce emissions while improving quality of life. Critics warn that such measures impose economic costs; nevertheless, the long-term costs of inaction, including crop failures, displacement and infrastructure damage, are considerably greater.

Ultimately, climate change challenges the assumption that economic growth and environmental stability are inherently opposed. Societies that embrace ambitious, equitable climate policies will not merely avoid catastrophe; they will build more resilient, healthier and more prosperous futures.`,
  },
};

/** Average essays for each band: sound structure, some errors, some vague or repetitive writing. */
export const MID_SAMPLES: Record<AgeBand, string> = {
  "8-10": `My Favourite Animal

My favourite animal is the penguin. Penguins live in cold places like Antarctica. They are black and white and they waddle when they walk.

Penguins cant fly but they are really good swimmers. They use there wings like flippers to swim fast in the sea. They eat fish and squid. The dad penguin keeps the egg warm on his feet for a long time.

I like penguins because they are funny and cute. One day I want to go to the zoo and see a real penguin. I think penguins are the best animals in the world.`,
  "11-13": `Why Every School Should Have a Garden

Many schools have playgrounds and sports fields, but not many have gardens. I think every school should have a garden because it helps students learn, stay healthy and work together.

First, a garden is a great way to learn science. Students can see how seeds grow into plants and learn what plants need, like sunlight and water. This is more interesting than just reading about it in a textbook. At my school we planted beans and measured them every week.

Second, gardens can help students eat healthier. When kids grow their own vegetables they are more likely to try them. For example my friend never ate carrots until she grew them herself. Now she eats them all the time.

Also, gardening teaches teamwork. Students have to share jobs like watering, weeding and picking. If someone forgets to water the plants they could die, so everyone has to be responsible.

Some people might say gardens cost to much money or take too much time. However, a garden can be small and parents can help. In conclusion, school gardens are a good idea because they help students learn, eat well and work as a team.`,
  "14-16": `Should Homework Be Banned?

Homework has been part of school for a very long time, but many students and parents now question whether it is actually useful. While homework can help students practise skills, I believe it should be limited rather than completely banned.

One argument against homework is that it causes stress. Many teenagers have busy lives with sports, jobs and family responsibilities. When they also have hours of homework every night, they can feel overwhelmed and tired. Some studies have shown that too much homework can lead to anxiety and lack of sleep, which actually makes learning harder.

Another problem is that homework is not fair for everyone. Some students have quiet places to work and parents who can help them, but others do not. This means homework can make the gap between students bigger instead of smaller.

On the other hand, homework does have some benefits. It gives students time to practise what they learned in class, and it can teach them how to manage their time. For subjects like maths and languages, regular practice is really important. If homework was banned completely, some students might fall behind.

Overall, I think the best solution is to have less homework but make it more meaningful. Teachers should give short tasks that actually help students understand the lesson, instead of busy work. This way students can still practise without feeling stressed and exhausted. Homework should help learning, not get in the way of it.`,
  "17+": `The Role of Social Media in Modern Politics

Social media has changed many aspects of daily life, and politics is no exception. Platforms such as Twitter, Facebook and TikTok allow politicians to communicate directly with voters and enable citizens to share their opinions instantly. However, this shift has both positive and negative consequences for democracy.

On the positive side, social media has made politics more accessible. In the past, people relied on newspapers and television to learn about political issues, and these sources were controlled by a small number of organisations. Today, anyone with a smartphone can follow politicians, read different viewpoints and participate in discussions. This has helped to engage younger voters, who might otherwise feel disconnected from politics. Movements such as climate strikes have used social media to organise protests around the world.

However, social media also creates serious problems. One of the biggest issues is the spread of misinformation. False stories can spread very quickly online, and many users do not check whether information is accurate before sharing it. This can influence elections and reduce trust in institutions. In addition, algorithms tend to show users content that matches their existing beliefs, which can create echo chambers and increase polarisation.

Another concern is the way politicians use social media. Short posts and videos encourage simple slogans rather than detailed policy discussion. Politicians may focus on getting attention rather than explaining complex issues, which can lower the quality of political debate.

In conclusion, social media has made politics more open and participatory, but it has also introduced risks such as misinformation and polarisation. Governments and technology companies need to work together to reduce these problems, for example by improving fact-checking and making algorithms more transparent. Citizens also have a responsibility to think critically about what they read online. If these steps are taken, social media can strengthen democracy rather than weaken it.`,
};
