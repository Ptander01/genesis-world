// Gospel Parallels — a synopsis matrix: each parable against where it appears in
// the four Gospels. The verse addresses are facts (uncopyrightable) and the
// harmony format is a centuries-old convention; this table is compiled from
// standard Gospel harmonies and cross-checked, not transcribed from any single
// publisher's layout or commentary.
//
// This is deliberately its OWN dataset, separate from `gospels-data.json`'s
// `parables` (34, curated with topic/lesson/place for the atlas). This is a
// fuller synopsis list (41) that includes similitudes and sayings — consistent
// with the Context pane's Parable Structure study, which distinguishes the four
// forms of parabolic speech — so it does not disturb the atlas's 34-count.
//
// A `null` means the parable does not appear in that Gospel. Two Luke cells
// (Mustard Seed, Leaven) were obscured by glare in the source photo and filled
// from the standard harmony (Luke 13:18-19 and 13:20-21).

export const parables = [
  { name: 'The Bridegroom, Cloth and Wineskins', matthew: '9:10-17', mark: '2:15-22', luke: '5:29-39', john: null },
  { name: 'The Sower', matthew: '13:3-23', mark: '4:3-20', luke: '8:5-15', john: null },
  { name: 'The Lamp', matthew: '5:15-16', mark: '4:21-25', luke: '8:16-18; 11:33', john: null },
  { name: 'The Seed Growing', matthew: null, mark: '4:26-29', luke: null, john: null },
  { name: 'The Weeds', matthew: '13:24-30, 36-43', mark: null, luke: null, john: null },
  { name: 'The Mustard Seed', matthew: '13:31-32', mark: '4:30-32', luke: '13:18-19', john: null },
  { name: 'The Leaven', matthew: '13:33-35', mark: null, luke: '13:20-21', john: null },
  { name: 'The Hidden Treasure', matthew: '13:44', mark: null, luke: null, john: null },
  { name: 'The Pearl of Great Price', matthew: '13:45-46', mark: null, luke: null, john: null },
  { name: 'The Net', matthew: '13:47-50', mark: null, luke: null, john: null },
  { name: 'The Householder', matthew: '13:51-53', mark: null, luke: null, john: null },
  { name: 'On Defilement', matthew: '15:1-20', mark: '7:1-23', luke: null, john: null },
  { name: 'The Narrow Door', matthew: '7:13-14', mark: null, luke: '13:22-30', john: null },
  { name: 'The Unmerciful Servant', matthew: '18:23-35', mark: null, luke: null, john: null },
  { name: 'The Good Samaritan', matthew: null, mark: null, luke: '10:29-37', john: null },
  { name: 'The Friend at Midnight', matthew: null, mark: null, luke: '11:5-10', john: null },
  { name: 'The Rich Fool', matthew: null, mark: null, luke: '12:16-21', john: null },
  { name: 'The Waiting Servants', matthew: null, mark: null, luke: '12:35-38', john: null },
  { name: 'The Watchful Householder', matthew: '24:42-44', mark: null, luke: '12:39-40', john: null },
  { name: 'The Wise Steward and the Wicked Steward', matthew: '24:45-51', mark: null, luke: '12:41-48', john: null },
  { name: 'The Fig Tree (barren)', matthew: null, mark: null, luke: '13:6-9', john: null },
  { name: 'The Guests', matthew: null, mark: null, luke: '14:7-11', john: null },
  { name: 'The Banquet', matthew: null, mark: null, luke: '14:12-24', john: null },
  { name: 'The Lost Sheep', matthew: '18:10-14', mark: null, luke: '15:1-7', john: null },
  { name: 'The Lost Coin', matthew: null, mark: null, luke: '15:8-10', john: null },
  { name: 'The Lost Son', matthew: null, mark: null, luke: '15:11-32', john: null },
  { name: 'The Unrighteous Steward', matthew: null, mark: null, luke: '16:1-13', john: null },
  { name: 'The Rich Man and Lazarus', matthew: null, mark: null, luke: '16:19-31', john: null },
  { name: 'The Returning Servant', matthew: null, mark: null, luke: '17:7-10', john: null },
  { name: 'The Unjust Judge and the Widow', matthew: null, mark: null, luke: '18:1-8', john: null },
  { name: 'The Pharisee and the Publican', matthew: null, mark: null, luke: '18:9-14', john: null },
  { name: 'The Laborers in the Vineyard', matthew: '20:1-16', mark: null, luke: null, john: null },
  { name: 'The Fig Tree (cursed)', matthew: '21:18-22', mark: '11:12-24', luke: null, john: null },
  { name: 'The Ten Minas', matthew: null, mark: null, luke: '19:11-27', john: null },
  { name: 'The Two Sons', matthew: '21:28-32', mark: null, luke: null, john: null },
  { name: 'The Tenants', matthew: '21:33-46', mark: '12:1-12', luke: '20:9-18', john: null },
  { name: 'The Wedding Banquet', matthew: '22:1-14', mark: null, luke: null, john: null },
  { name: 'The Fig Tree (lesson)', matthew: '24:32-35', mark: '13:28-31', luke: '21:29-33', john: null },
  { name: 'The Ten Virgins', matthew: '25:1-13', mark: null, luke: null, john: null },
  { name: 'The Talents', matthew: '25:14-30', mark: null, luke: null, john: null },
  { name: 'The Sheep and the Goats', matthew: '25:31-46', mark: null, luke: null, john: null },
]

// Miracles — same synopsis shape, from the same source basis (standard Gospel
// harmonies). Single-pericope rows, so a clean matrix like the parables.
export const miracles = [
  { name: 'Water into wine', matthew: null, mark: null, luke: null, john: '2:1-11' },
  { name: "Official's son healed", matthew: null, mark: null, luke: null, john: '4:46-54' },
  { name: 'Demoniac in the synagogue', matthew: null, mark: '1:21-28', luke: '4:33-37', john: null },
  { name: "Peter's mother-in-law", matthew: '8:14-17', mark: '1:29-31', luke: '4:38-39', john: null },
  { name: 'Many healed at sunset', matthew: null, mark: '1:32-34', luke: '4:40-41', john: null },
  { name: 'Miraculous catch of fish', matthew: null, mark: null, luke: '5:4-11', john: null },
  { name: 'A leper', matthew: '8:2-4', mark: '1:40-45', luke: '5:12-16', john: null },
  { name: 'A paralytic', matthew: '9:2-8', mark: '2:1-12', luke: '5:17-26', john: null },
  { name: 'Healing at Bethesda', matthew: null, mark: null, luke: null, john: '5:2-15' },
  { name: 'Withered hand in a synagogue', matthew: '12:9-14', mark: '3:1-6', luke: '6:6-11', john: null },
  { name: 'Many healed', matthew: '12:15-21', mark: '3:7-12', luke: '6:17-19', john: null },
  { name: "Centurion's servant", matthew: '8:5-13', mark: null, luke: '7:1-10', john: null },
  { name: "Widow's son raised at Nain", matthew: null, mark: null, luke: '7:11-17', john: null },
  { name: 'Demon-possessed man healed', matthew: '12:22-23', mark: '3:20-21', luke: null, john: null },
  { name: 'Calming of the storm', matthew: '8:23-27', mark: '4:36-41', luke: '8:23-25', john: null },
  { name: 'Demonic legion cast out', matthew: '8:28-34', mark: '5:1-20', luke: '8:26-39', john: null },
  { name: 'Woman with the flow of blood', matthew: '9:20-22', mark: '5:24-34', luke: '8:42-48', john: null },
  { name: "Raising of Jairus' daughter", matthew: '9:23-26', mark: '5:35-43', luke: '8:49-56', john: null },
  { name: 'Two blind men', matthew: '9:27-31', mark: null, luke: null, john: null },
  { name: 'A mute demoniac', matthew: '9:32-34', mark: null, luke: null, john: null },
  { name: 'Feeding of the five thousand', matthew: '14:13-21', mark: '6:30-44', luke: '9:10-17', john: '6:1-14' },
  { name: 'Walking on water', matthew: '14:22-33', mark: '6:45-52', luke: null, john: '6:16-21' },
  { name: "Syro-Phoenician woman's daughter", matthew: '15:21-28', mark: '7:24-30', luke: null, john: null },
  { name: 'Deaf mute healed', matthew: null, mark: '7:31-37', luke: null, john: null },
  { name: 'Feeding of the four thousand', matthew: '15:29-39', mark: '8:1-10', luke: null, john: null },
  { name: 'Blind man of Bethsaida', matthew: null, mark: '8:22-26', luke: null, john: null },
  { name: 'Demoniac boy', matthew: '17:14-19', mark: '9:14-29', luke: '9:37-43', john: null },
  { name: 'The man born blind', matthew: null, mark: null, luke: null, john: '9:1-7' },
  { name: 'Crippled woman on the Sabbath', matthew: null, mark: null, luke: '13:10-13', john: null },
  { name: 'Man with dropsy on the Sabbath', matthew: null, mark: null, luke: '14:2-6', john: null },
  { name: 'Raising of Lazarus', matthew: null, mark: null, luke: null, john: '11:38-44' },
  { name: 'Ten lepers cleansed', matthew: null, mark: null, luke: '17:11-14', john: null },
  { name: 'Two blind men near Jericho', matthew: '20:29-34', mark: '10:46-52', luke: '18:35-43', john: null },
  { name: 'Many healed in the temple', matthew: '21:14', mark: null, luke: null, john: null },
  { name: 'The severed ear', matthew: null, mark: null, luke: '22:51', john: null },
  { name: 'The Resurrection', matthew: '28:1-20', mark: '16:1-19', luke: '24:1-53', john: '20:1-31' },
  { name: 'Miraculous catch of fish (after)', matthew: null, mark: null, luke: null, john: '21:1-8' },
]

export const PARALLEL_GOSPELS = ['matthew', 'mark', 'luke', 'john']
export const GOSPEL_LABEL = { matthew: 'Matthew', mark: 'Mark', luke: 'Luke', john: 'John' }

// Category catalog the parallels component walks. Events/harmony are held out:
// that table's overview-span rows and photo glare made the addresses too
// uncertain to ship, and this project doesn't publish data it can't stand behind.
export const CATEGORIES = [
  { key: 'parables', label: 'Parables', item: 'Parable', rows: parables },
  { key: 'miracles', label: 'Miracles', item: 'Miracle', rows: miracles },
]
