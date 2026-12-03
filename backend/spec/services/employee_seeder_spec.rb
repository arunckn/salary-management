require "rails_helper"
require "tmpdir"

RSpec.describe EmployeeSeeder do
  let(:tmpdir) { Dir.mktmpdir }
  let(:first_names_path) { File.join(tmpdir, "first.txt").tap { |p| File.write(p, "Ada\nGrace\n\n  Linus  \n") } }
  let(:last_names_path) { File.join(tmpdir, "last.txt").tap { |p| File.write(p, "Lovelace\nHopper\nTorvalds\n") } }
  let(:today) { Date.new(2026, 12, 1) }

  after { FileUtils.remove_entry(tmpdir) }

  def seeder(**options)
    described_class.new(
      count: 50,
      first_names_path: first_names_path,
      last_names_path: last_names_path,
      today: today,
      **options
    )
  end

  it "inserts the requested number of employees" do
    expect(seeder.call).to eq(50)
    expect(Employee.count).to eq(50)
  end

  it "builds full names only from the provided name files" do
    seeder.call

    Employee.pluck(:full_name).each do |name|
      first, last = name.split(" ", 2)
      expect(%w[Ada Grace Linus]).to include(first)
      expect(%w[Lovelace Hopper Torvalds]).to include(last)
    end
  end

  it "produces records that pass model validations" do
    seeder.call

    expect(Employee.all).to all(be_valid)
  end

  it "generates unique emails" do
    seeder(count: 500).call

    expect(Employee.distinct.count(:email)).to eq(500)
  end

  it "is deterministic for the same seed" do
    first_run = seeder(seed: 7).build_rows
    second_run = seeder(seed: 7).build_rows

    expect(first_run.map { |r| r.except(:created_at, :updated_at) })
      .to eq(second_run.map { |r| r.except(:created_at, :updated_at) })
  end

  it "varies with a different seed" do
    expect(seeder(seed: 1).build_rows.map { |r| r[:salary] })
      .not_to eq(seeder(seed: 2).build_rows.map { |r| r[:salary] })
  end

  it "replaces existing employees instead of appending" do
    create(:employee, email: "keep-me@acme.test")

    seeder.call

    expect(Employee.count).to eq(50)
    expect(Employee.exists?(email: "keep-me@acme.test")).to be(false)
  end

  it "writes in batches rather than row by row" do
    allow(Employee).to receive(:insert_all!).and_call_original

    seeder(count: 45, batch_size: 20).call

    expect(Employee).to have_received(:insert_all!).exactly(3).times
  end

  it "keeps hire dates in the past and salaries positive" do
    rows = seeder(count: 200).build_rows

    expect(rows.map { |r| r[:hire_date] }).to all(be <= today)
    expect(rows.map { |r| r[:salary] }).to all(be > 0)
  end

  it "fails loudly when a name file is empty" do
    File.write(first_names_path, "\n")

    expect { seeder }.to raise_error(ArgumentError, /No names found/)
  end
end
