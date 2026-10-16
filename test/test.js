const parser = require('../')
const fs = require('fs')
const should = require('should')

const srt = fs.readFileSync('./test/files/srt/latin.srt', { encoding: 'utf-8' });

describe('subtitles-parser', function() {

    describe('testing SubRip part', function() {
        var data;

        it('parser.fromSrt() should execute without crashes', function() {
             data = parser.fromSrt(srt);
        });

        it('parser.fromSrt() should return array', function() {
            data.should.be.an.instanceOf(Array);
        });

        it('parser.fromSrt() should contain valid subtitle objects', function() {
            for (var i in data) {
                var s = data[i];
                s.should.have.property('id');
                s.should.have.property('startTime');
                s.should.have.property('endTime');
                s.should.have.property('text');
            }
        });

        var originalData;
        it('parser.toSrt() should execute without crashes', function() {
             originalData = parser.toSrt(data);
        });

        it('parser.toSrt() should convert object back as it was before without changes', function() {
            (srt.trim() === originalData.trim()).should.be.ok;
        });

        var dataMs;
        it('parser.fromSrt() should successfully convert time to ms', function() {
            dataMs = parser.fromSrt(srt, { useMs: true });
        });

        var originalDataMs;
        it('parser.toSrt() should execute without crashes when using ms', function() {
             originalDataMs = parser.toSrt(dataMs);
        });

        it('parser.fromSrt() should convert object with ms back as it was before without changes', function() {
            (srt.trim() === originalDataMs.trim()).should.be.ok;
        });
    });
});

describe('non latin languages', () => {
    const languages = [
        { file: 'latin' },
        { file: 'hindi', lang: 'hin' },
        { file: 'kannada', lang: 'kan' },
        { file: 'thai', lang: 'tha' }
    ]
    languages.forEach(lang => {
        describe(`Language ${lang.file}`,  () => {
            const srt = fs.readFileSync(`./test/files/srt/${lang.file}.srt`, { encoding: 'utf-8' });
            const expectedJson = require(`./files/js/${lang.file}`)
        
            let data
            
            it('parser.fromSrt() should execute without crashes', function() {
                data = parser.fromSrt(srt, { language: lang.lang });
            });
        
            it('parser.fromSrt() should return array', function() {
                data.should.be.an.instanceOf(Array)
                data.should.have.length(expectedJson.length)
            });
        
            it('parser.fromSrt() should contain valid subtitle objects', function() {
                for (let i in expectedJson) {
                    let s = data[i]
                    let check = expectedJson[i]
        
                    s.should.have.property('id');
                    s.should.have.property('startTime', check.startTime);
                    s.should.have.property('endTime', check.endTime);
                    s.should.have.property('text', check.text);
                }
            });
        })
    })

})

describe('edge cases', () => {
    it('fromSrt() should return milliseconds when useMs is set', () => {
        const data = parser.fromSrt('1\n01:30:30,958 --> 00:00:02,000\nText\n\n', { useMs: true })
        data.should.have.length(1)
        data[0].startTime.should.equal(5430958)
        data[0].endTime.should.equal(2000)
    })

    it('fromSrt() should parse cue settings', () => {
        const data = parser.fromSrt('1\n00:00:01,000 --> 00:00:02,000 align:start position:10%\nText\n\n')
        data[0].should.have.property('settings')
        data[0].settings.cuebox.should.eql({ align: 'start', position: '10%' })
    })

    it('fromSrt() should not add settings without cue settings', () => {
        const data = parser.fromSrt('1\n00:00:01,000 --> 00:00:02,000\nText\n\n')
        data[0].should.not.have.property('settings')
    })

    it('fromSrt() should handle windows line endings', () => {
        const data = parser.fromSrt('1\r\n00:00:01,000 --> 00:00:02,000\r\nText\r\n\r\n')
        data.should.have.length(1)
        data[0].text.should.equal('Text')
    })

    it('fromSrt() should accept any string as identifier', () => {
        const data = parser.fromSrt('intro\n00:00:01,000 --> 00:00:02,000\nText\n\n')
        data[0].id.should.equal('intro')
    })

    it('fromSrt() should return empty array for empty input', () => {
        parser.fromSrt('').should.eql([])
    })

    it('toSrt() should return empty string for non-array input', () => {
        parser.toSrt('foo').should.equal('')
        parser.toSrt(undefined).should.equal('')
    })

    it('toSrt() should convert milliseconds to timestamps', () => {
        const res = parser.toSrt([{ id: '1', startTime: 5430958, endTime: 2000, text: 'Text' }])
        res.should.equal('1\r\n01:30:30,958 --> 00:00:02,000\r\nText\r\n\r\n')
    })

    it('toSrt() should pad milliseconds to three digits', () => {
        const res = parser.toSrt([{ id: '1', startTime: 5, endTime: 42, text: 'Text' }])
        res.should.containEql('00:00:00,005 --> 00:00:00,042')
    })

    it('toSrt() should keep timestamp strings and convert line breaks', () => {
        const res = parser.toSrt([{ id: '1', startTime: '00:00:01,000', endTime: '00:00:02,000', text: 'A\nB' }])
        res.should.equal('1\r\n00:00:01,000 --> 00:00:02,000\r\nA\r\nB\r\n\r\n')
    })
})
