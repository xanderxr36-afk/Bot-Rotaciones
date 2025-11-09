const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  SlashCommandBuilder,
  REST,
  Routes,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require('discord.js');

// ⚙️ Configuración usando variables de entorno (Render las usará)
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const CANAL_BALANCES_ID = process.env.CANAL_BALANCES_ID;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// 🧩 Comando /balance
const commands = [
  new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Abre el formulario para enviar un balance'),
].map(command => command.toJSON());

// 🔄 Registrar comando
const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    console.log('Registrando comando /balance...');
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );
    console.log('✅ Comando /balance registrado correctamente.');
  } catch (error) {
    console.error('❌ Error al registrar el comando:', error);
  }
})();

// 🧠 Cuando el bot se conecta
client.once('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);
});

// 📩 Al usar el comando /balance
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName === 'balance') {

    const modal = new ModalBuilder()
      .setCustomId('formBalance')
      .setTitle('Agregar Balance');

    const campos = [
      { id: 'fecha', label: '📅 Fecha (YYYY-MM-DD)', style: TextInputStyle.Short, required: true },
      { id: 'nombre', label: '👤 Nombre', style: TextInputStyle.Short, required: true },
      { id: 'cuanto', label: '💰 Cuánto', style: TextInputStyle.Short, required: true },
      { id: 'motivo', label: '📝 Motivo', style: TextInputStyle.Paragraph, required: true },
      { id: 'link', label: '🔗 Link de foto (opcional)', style: TextInputStyle.Short, required: false }
    ];

    modal.addComponents(...campos.map(campo =>
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId(campo.id)
          .setLabel(campo.label)
          .setStyle(campo.style)
          .setRequired(campo.required)
      )
    ));

    await interaction.showModal(modal);
  }
});

// 🧾 Cuando el usuario envía el formulario
client.on('interactionCreate', async interaction => {
  if (!interaction.isModalSubmit()) return;
  if (interaction.customId === 'formBalance') {
    const fecha = interaction.fields.getTextInputValue('fecha');
    const nombre = interaction.fields.getTextInputValue('nombre');
    const cuanto = interaction.fields.getTextInputValue('cuanto');
    const motivo = interaction.fields.getTextInputValue('motivo');
    const link = interaction.fields.getTextInputValue('link');

    const canal = await client.channels.fetch(CANAL_BALANCES_ID).catch(() => null);

    if (!canal) {
      await interaction.reply({ content: '❌ No se encontró el canal configurado.', ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('💸 Nuevo Balance Registrado')
      .setColor('Green')
      .addFields(
        { name: '📅 Fecha', value: fecha, inline: true },
        { name: '👤 Nombre', value: nombre, inline: true },
        { name: '💰 Cuánto', value: cuanto, inline: true },
        { name: '📝 Motivo', value: motivo, inline: false }
      )
      .setFooter({ text: `Enviado por ${interaction.user.tag}` })
      .setTimestamp();

    if (link) embed.setImage(link);

    await canal.send({ embeds: [embed] });
    await interaction.reply({ content: '✅ Balance enviado correctamente.', ephemeral: true });
  }
});

client.login(TOKEN);
