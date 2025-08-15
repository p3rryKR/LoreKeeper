require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// In-memory lore store
let loreEntries = [];

// Slash commands
const commands = [
  new SlashCommandBuilder()
    .setName('lore')
    .setDescription('Manage and view lore')
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a new lore entry')
        .addStringOption(opt =>
          opt.setName('text')
            .setDescription('The lore text')
            .setRequired(true)
        )
        .addAttachmentOption(opt =>
          opt.setName('image')
            .setDescription('Optional image for the lore')
        )
    )
    .addSubcommand(sub =>
      sub.setName('random')
        .setDescription('Show a random lore entry')
    )
    .addSubcommand(sub =>
      sub.setName('search')
        .setDescription('Search for lore entries containing a keyword')
        .addStringOption(opt =>
          opt.setName('keyword')
            .setDescription('Word to search for')
            .setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('List all lore entries')
    )
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a lore entry by its number')
        .addIntegerOption(opt =>
          opt.setName('number')
            .setDescription('The lore number from /lore list')
            .setRequired(true)
        )
    )
].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log('Registering slash commands...');
    await rest.put(
      Routes.applicationGuildCommands('1405784062924423228', '1316777187982053386'), // Replace with your bot's Client ID
      { body: commands }
    );
    console.log('Slash commands registered.');
  } catch (error) {
    console.error(error);
  }
})();

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'lore') {
    const sub = interaction.options.getSubcommand();

    if (sub === 'add') {
      const text = interaction.options.getString('text');
      const image = interaction.options.getAttachment('image');

      loreEntries.push({
        text,
        image: image ? image.url : null,
        addedBy: interaction.user.tag
      });

      await interaction.reply(`📜 Lore added by **${interaction.user.tag}**!\n"${text}"${image ? `\n🖼 ${image.url}` : ''}`);
    }

    else if (sub === 'random') {
      if (loreEntries.length === 0) {
        return interaction.reply('⚠ No lore entries yet!');
      }
      const entry = loreEntries[Math.floor(Math.random() * loreEntries.length)];
      await interaction.reply(`📜 Random Lore (by ${entry.addedBy}):\n"${entry.text}"${entry.image ? `\n🖼 ${entry.image}` : ''}`);
    }

    else if (sub === 'search') {
      const keyword = interaction.options.getString('keyword').toLowerCase();
      const results = loreEntries.filter(e => e.text.toLowerCase().includes(keyword));

      if (results.length === 0) {
        return interaction.reply(`🔍 No lore found for "${keyword}".`);
      }

      let replyText = `🔍 Found ${results.length} lore entries for "${keyword}":\n`;
      results.forEach((e, i) => {
        replyText += `\n${i + 1}. "${e.text}" - added by ${e.addedBy}`;
      });

      await interaction.reply(replyText);
    }

    else if (sub === 'list') {
      if (loreEntries.length === 0) {
        return interaction.reply('📜 No lore entries yet.');
      }

      let replyText = `📜 All Lore Entries:\n`;
      loreEntries.forEach((e, i) => {
        replyText += `\n${i + 1}. "${e.text}" - added by ${e.addedBy}`;
      });

      await interaction.reply(replyText);
    }

    else if (sub === 'remove') {
      const number = interaction.options.getInteger('number');

      if (number < 1 || number > loreEntries.length) {
        return interaction.reply('⚠ Invalid lore number.');
      }

      const removed = loreEntries.splice(number - 1, 1)[0];
      await interaction.reply(`🗑 Removed lore #${number}: "${removed.text}"`);
    }
  }
});

client.login(process.env.TOKEN);