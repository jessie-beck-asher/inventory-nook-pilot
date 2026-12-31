<template>
  <NookScreen title="Viewing your book clubs">
    <div class="nook-text">
      <p><strong>Events</strong> in the menu shows every book club and event you've made in Square. Upcoming ones are first, then past ones.</p>
      <ul>
        <li><strong>1 of 10 sold:</strong> 1 ticket is sold, out of 10 seats.</li>
        <li><strong>6 left</strong> (green): there are still seats.</li>
        <li><strong>Sold out</strong> (yellow): there are no seats left.</li>
        <li><strong>Oversold</strong> (red): more tickets were sold than there are seats.</li>
        <li><strong>A gray label:</strong> the event is over.</li>
        <li><strong>Tiles or List:</strong> both show the same events. List fits more on the screen and has pictures. Inventory Nook remembers which one you picked on this device.</li>
      </ul>
      <h2 class="nook-title-section">See who bought tickets</h2>
      <ol>
        <li>Open <strong>Events</strong> from the menu.</li>
        <li>Press the event.</li>
        <li>Look under <strong>Who bought tickets</strong> for each person's name, email and how many tickets they have.</li>
      </ol>
      <p>If someone buys tickets for friends, only the buyer's name shows.</p>
      <h2 class="nook-title-section">If something doesn't look right</h2>
      <ul>
        <li><strong>A ticket you just sold isn't there:</strong> wait a minute. Events checks Square every minute while it's open, and when you come back to it.</li>
        <li><strong>"No name in Square":</strong> the ticket was sold without saving who bought it, such as at the register.</li>
        <li><strong>A refunded ticket still counts:</strong> in Square, check that the ticket was put back in stock when it was refunded.</li>
        <li><strong>An event is missing, or its name, date or seats are wrong:</strong> fix it in Square. Events can only be made and changed there. Archived ones don't show here.</li>
        <li><strong>"This might be out of date":</strong> Square is slow or down. Inventory Nook keeps trying, and the message goes away once it works.</li>
      </ul>
    </div>
    <NuxtLink class="nook-link" to="/help">Back to Help</NuxtLink>
  </NookScreen>
</template>

<script setup lang="ts">
useHead({ title: "Viewing your book clubs" });
</script>
